import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, CalendarClock, CheckCircle2, Clock3, FileQuestion } from 'lucide-react'
import { startExam } from '@/app/actions/learning'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { requireSignedInUser } from '@/lib/auth/session'
import { getStudentProfile } from '@/lib/data'
import { getExamDetailsForStudent } from '@/lib/student-queries'

export const dynamic = 'force-dynamic'

export default async function ExamDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireSignedInUser()
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const [profile, exam] = await Promise.all([getStudentProfile(user.id), getExamDetailsForStudent(user.id, id)])
  if (!profile) redirect('/onboarding')
  if (!exam) notFound()
  const activeAttempt = exam.attempts.find((attempt) => attempt.status === 'in_progress')
  const lastAttempt = exam.attempts.find((attempt) => attempt.status === 'submitted')
  const canStart = Boolean(activeAttempt || exam.attempts.filter((attempt) => attempt.status === 'submitted').length < exam.maxAttempts)
  const scheduledInFuture = exam.startsAt && exam.startsAt > new Date()
  const ended = exam.endsAt && exam.endsAt < new Date()
  return <DashboardLayout user={user} studentCode={profile.studentCode}>
    <main className="content">
      <Link className="back-link" href="/exams"><ArrowLeft aria-hidden="true" size={15} /> All exams</Link>
      <div className="page-heading"><div><div className="eyebrow">{exam.examType} · {exam.batchName}</div><h1 className="page-title">{exam.title}</h1><p className="page-subtitle">{exam.description || 'Read each question carefully and submit your answers before time runs out.'}</p></div></div>
      <div className="exam-detail-grid">
        <section className="panel"><div className="panel-heading"><div><h2 className="panel-title">Before you begin</h2><p className="panel-caption">Your attempt is saved to your account.</p></div><FileQuestion aria-hidden="true" color="var(--primary)" size={19} /></div>
          <div className="exam-facts"><div><Clock3 aria-hidden="true" size={17} /><span><strong>{exam.durationMinutes} minutes</strong><small>One continuous timed session</small></span></div><div><FileQuestion aria-hidden="true" size={17} /><span><strong>{exam.questionCount} questions</strong><small>Multiple-choice questions</small></span></div><div><CalendarClock aria-hidden="true" size={17} /><span><strong>{exam.maxAttempts} attempt{exam.maxAttempts > 1 ? 's' : ''} allowed</strong><small>Results are available after submission</small></span></div></div>
          {scheduledInFuture && <p className="form-error">This exam opens {exam.startsAt?.toLocaleString()}.</p>}{ended && <p className="form-error">This exam is now closed.</p>}
          {activeAttempt && <form action={startExam}><input name="examId" type="hidden" value={exam.id} /><button className="button" type="submit">Resume your attempt</button></form>}
          {!activeAttempt && canStart && !scheduledInFuture && !ended && <form action={startExam}><input name="examId" type="hidden" value={exam.id} /><button className="button" type="submit">Start exam</button></form>}
          {!canStart && lastAttempt && <Link className="button" href={`/exams/results/${lastAttempt.id}`}>View your result <CheckCircle2 aria-hidden="true" size={15} /></Link>}
        </section>
        <aside className="exam-note"><span className="eyebrow">A few helpful notes</span><h2>Settle in before you start.</h2><ul><li>Choose a quiet place and keep your device charged.</li><li>Your answers are checked when you submit the exam.</li><li>Leaving the page does not pause the timer.</li></ul><span className="exam-note-meta">Your latest attempt: {exam.attempts.length ? `${exam.attempts[0].status.replace('_', ' ')} · ${exam.attempts[0].totalMarks ?? 'score pending'}` : 'Not started'}</span></aside>
      </div>
    </main>
  </DashboardLayout>
}
