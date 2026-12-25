import Link from 'next/link'
import { ArrowLeft, BookOpen, Clock3 } from 'lucide-react'
import { createPracticeExam } from '@/app/actions/learning'
import { requireSignedInUser } from '@/lib/auth/session'
import { getStudentProfile } from '@/lib/data'
import { getPracticeCatalogForStudent } from '@/lib/student-queries'
import PracticeExamForm from '@/components/exams/practice-exam-form'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function PracticeExamPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const user = await requireSignedInUser()
  const profile = await getStudentProfile(user.id)
  if (!profile) redirect('/onboarding')
  const [{ error }, catalog] = await Promise.all([
    searchParams,
    getPracticeCatalogForStudent(profile.academicGroup),
  ])
  const errorMessage = error === 'not-enough'
    ? 'The selected class, subject, and topic do not have enough eligible questions. Choose a broader selection or a smaller question count.'
    : error === 'invalid'
    ? 'Choose valid class, subject, and topic selections, plus a question count from 1–100 and a time limit from 1–240 minutes.'
      : null

  return (
    <main className="content">
      <Link className="back-link" href="/exams"><ArrowLeft aria-hidden="true" size={15} /> All exams</Link>
      <div className="page-heading">
        <div><div className="eyebrow">Build a quick quiz</div><h1 className="page-title">Create a practice exam</h1><p className="page-subtitle">Choose a subject, question count, and time limit. Questions are randomly selected from the published question bank.</p></div>
      </div>
      {catalog.length ? (
        <div className="exam-detail-grid">
          <section className="panel">
            <div className="panel-heading"><div><h2 className="panel-title">Set up your exam</h2><p className="panel-caption">Your completed results will be saved in your practice history.</p></div><BookOpen aria-hidden="true" color="var(--primary)" size={19} /></div>
            {errorMessage && <p className="form-error" role="alert">{errorMessage}</p>}
            <PracticeExamForm catalog={catalog} action={createPracticeExam} />
          </section>
          <aside className="exam-note"><span className="eyebrow">Ready when you are</span><h2>Your quiz, your pace.</h2><ul><li>Only published multiple-choice questions with answer keys are included.</li><li>The timer starts when you begin the exam.</li><li>After submission, review the correct answers and your score.</li></ul><span className="exam-note-meta"><Clock3 aria-hidden="true" size={13} /> Each quiz is saved to your account.</span></aside>
        </div>
      ) : (
        <div className="empty-state catalog-empty"><BookOpen aria-hidden="true" size={24} /><strong>No practice questions available</strong><span>There are no published, answer-keyed questions for your academic group yet.</span></div>
      )}
    </main>
  )
}
