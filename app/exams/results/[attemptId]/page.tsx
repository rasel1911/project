import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, CheckCircle2, CircleHelp, Clock3, XCircle } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { requireSignedInUser } from '@/lib/auth/session'
import { getStudentProfile } from '@/lib/data'
import { getExamResultForStudent } from '@/lib/student-queries'

export const dynamic = 'force-dynamic'

export default async function ExamResultPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const user = await requireSignedInUser()
  const { attemptId } = await params
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) notFound()
  const [profile, result] = await Promise.all([getStudentProfile(user.id), getExamResultForStudent(user.id, attemptId)])
  if (!profile) redirect('/onboarding')
  if (!result) notFound()
  const completed = result.status === 'submitted'
  return <DashboardLayout user={user} studentCode={profile.studentCode}>
    <main className="content">
      <Link className="back-link" href="/exams"><ArrowLeft aria-hidden="true" size={15} /> All exams</Link>
      <section className="result-card">
        <span className="result-icon">{completed ? <CheckCircle2 aria-hidden="true" size={28} /> : <Clock3 aria-hidden="true" size={28} />}</span>
        <div className="eyebrow">{completed ? 'Attempt submitted' : 'Time expired'}</div>
        <h1 className="page-title">{result.examTitle}</h1>
        <p className="page-subtitle">{completed ? 'Your result is ready. Correct answers are not shown in this practice view.' : 'Your time ran out before the attempt was submitted.'}</p>
        <div className="result-score">{completed ? result.totalMarks ?? 0 : '—'}<small>marks</small></div>
        <div className="result-breakdown"><div><CheckCircle2 aria-hidden="true" size={17} /><strong>{result.correctCount}</strong><span>Correct</span></div><div><XCircle aria-hidden="true" size={17} /><strong>{result.incorrectCount}</strong><span>Incorrect</span></div><div><CircleHelp aria-hidden="true" size={17} /><strong>{result.unansweredCount}</strong><span>Unanswered</span></div></div>
        <Link className="button" href="/exams">Back to exams</Link>
      </section>
    </main>
  </DashboardLayout>
}
