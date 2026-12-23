import Link from 'next/link'
import { ArrowLeft, BookOpen, Clock3, FileQuestion } from 'lucide-react'
import { createPracticeExam } from '@/app/actions/learning'
import { requireSignedInUser } from '@/lib/auth/session'
import { getStudentProfile } from '@/lib/data'
import { getPracticeSubjectsForStudent } from '@/lib/student-queries'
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
  const [{ error }, subjects] = await Promise.all([
    searchParams,
    getPracticeSubjectsForStudent(profile.academicGroup),
  ])
  const errorMessage = error === 'not-enough'
    ? 'That subject does not have enough eligible questions for this quiz. Choose a smaller question count.'
    : error === 'invalid'
      ? 'Choose a subject and enter a question count from 1–100 and a time limit from 1–240 minutes.'
      : null

  return (
    <main className="content">
      <Link className="back-link" href="/exams"><ArrowLeft aria-hidden="true" size={15} /> All exams</Link>
      <div className="page-heading">
        <div><div className="eyebrow">Build a quick quiz</div><h1 className="page-title">Create a practice exam</h1><p className="page-subtitle">Choose a subject, question count, and time limit. Questions are randomly selected from the published question bank.</p></div>
      </div>
      {subjects.length ? (
        <div className="exam-detail-grid">
          <section className="panel">
            <div className="panel-heading"><div><h2 className="panel-title">Set up your exam</h2><p className="panel-caption">Your completed results will be saved in your practice history.</p></div><BookOpen aria-hidden="true" color="var(--primary)" size={19} /></div>
            {errorMessage && <p className="form-error" role="alert">{errorMessage}</p>}
            <form action={createPracticeExam} className="form-shell">
              <div className="field">
                <label htmlFor="subjectId">Subject</label>
                <select id="subjectId" name="subjectId" required defaultValue="">
                  <option disabled value="">Select a subject</option>
                  {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name} · {subject.questionCount} questions available</option>)}
                </select>
              </div>
              <div className="split-fields">
                <div className="field">
                  <label htmlFor="questionCount">Number of questions</label>
                  <input defaultValue={Math.min(10, subjects[0].questionCount)} id="questionCount" max="100" min="1" name="questionCount" required type="number" />
                  <span className="field-hint">Choose between 1 and 100. The selected subject must have enough questions.</span>
                </div>
                <div className="field">
                  <label htmlFor="durationMinutes">Time limit (minutes)</label>
                  <input defaultValue="20" id="durationMinutes" max="240" min="1" name="durationMinutes" required type="number" />
                  <span className="field-hint">Set a limit from 1 to 240 minutes.</span>
                </div>
              </div>
              <button className="button" type="submit">Create practice exam <FileQuestion aria-hidden="true" size={15} /></button>
            </form>
          </section>
          <aside className="exam-note"><span className="eyebrow">Ready when you are</span><h2>Your quiz, your pace.</h2><ul><li>Only published multiple-choice questions with answer keys are included.</li><li>The timer starts when you begin the exam.</li><li>After submission, review the correct answers and your score.</li></ul><span className="exam-note-meta"><Clock3 aria-hidden="true" size={13} /> Each quiz is saved to your account.</span></aside>
        </div>
      ) : (
        <div className="empty-state catalog-empty"><BookOpen aria-hidden="true" size={24} /><strong>No practice questions available</strong><span>There are no published, answer-keyed questions for your academic group yet.</span></div>
      )}
    </main>
  )
}
