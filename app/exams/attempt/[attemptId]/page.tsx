import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { ExamAttemptForm } from '@/components/dashboard/exam-attempt-form'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { requireSignedInUser } from '@/lib/auth/session'
import { getStudentProfile } from '@/lib/data'
import { getOwnedAttemptForStudent } from '@/lib/student-queries'

export const dynamic = 'force-dynamic'

export default async function TakeExamPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const user = await requireSignedInUser()
  const { attemptId } = await params
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) notFound()
  const [profile, attempt] = await Promise.all([getStudentProfile(user.id), getOwnedAttemptForStudent(user.id, attemptId)])
  if (!profile) redirect('/onboarding')
  if (!attempt) notFound()
  if (attempt.status !== 'in_progress') redirect(`/exams/results/${attempt.id}`)
  return <DashboardLayout user={user} studentCode={profile.studentCode}>
    <main className="content exam-content">
      <Link className="back-link" href="/exams"><ArrowLeft aria-hidden="true" size={15} /> Exit exam</Link>
      <div className="page-heading"><div><div className="eyebrow">Assessment in progress</div><h1 className="page-title">{attempt.examTitle}</h1><p className="page-subtitle">Your answers are submitted securely and scored on the server.</p></div></div>
      <ExamAttemptForm attemptId={attempt.id} expiresAt={attempt.expiresAt.toISOString()} questions={attempt.questions.map((question) => ({
        id: question.id,
        position: question.position,
        marks: question.marks,
        questionSnapshot: {
          text: (question.questionSnapshot as { text: string }).text,
          type: (question.questionSnapshot as { type: 'single_choice' | 'multiple_choice' }).type,
          difficulty: (question.questionSnapshot as { difficulty: string }).difficulty,
        },
        optionsSnapshot: question.optionsSnapshot,
      }))} />
    </main>
  </DashboardLayout>
}
