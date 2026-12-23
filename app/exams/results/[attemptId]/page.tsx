import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, CheckCircle2, CircleHelp, Clock3, XCircle } from 'lucide-react'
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
  const canReviewAnswers = completed && result.feedbackPolicy === 'after_submit'
  return (
    <main className="content">
      <Link className="back-link" href="/exams"><ArrowLeft aria-hidden="true" size={15} /> All exams</Link>
      <section className="result-card">
        <span className="result-icon">{completed ? <CheckCircle2 aria-hidden="true" size={28} /> : <Clock3 aria-hidden="true" size={28} />}</span>
        <div className="eyebrow">{completed ? 'Attempt submitted' : 'Time expired'}</div>
        <h1 className="page-title">{result.examTitle}</h1>
        <p className="page-subtitle">{completed ? canReviewAnswers ? 'Your result is ready. Review your answers below.' : 'Your result is ready.' : 'Your time ran out before the attempt was submitted.'}</p>
        <div className="result-score">{completed ? result.totalMarks ?? 0 : '—'}<small>marks</small></div>
        <div className="result-breakdown"><div><CheckCircle2 aria-hidden="true" size={17} /><strong>{result.correctCount}</strong><span>Correct</span></div><div><XCircle aria-hidden="true" size={17} /><strong>{result.incorrectCount}</strong><span>Incorrect</span></div><div><CircleHelp aria-hidden="true" size={17} /><strong>{result.unansweredCount}</strong><span>Unanswered</span></div></div>
        <Link className="button" href="/exams">Back to exams</Link>
      </section>
      {canReviewAnswers && result.questions.length > 0 && <section className="panel answer-review">
        <div className="panel-heading"><div><h2 className="panel-title">Answer review</h2><p className="panel-caption">Compare your selections with the answer key.</p></div></div>
        {result.questions.map((question) => {
          const snapshot = question.questionSnapshot as { text: string; explanation?: string | null; answerNotes?: string[] }
          const options = question.optionsSnapshot as { id: string; text: string }[]
          const correctIds = new Set(question.correctOptionIds)
          const selectedIds = new Set(question.selectedOptionIds)
          const isCorrect = selectedIds.size === correctIds.size && [...selectedIds].every((id) => correctIds.has(id))
          return <article className="answer-review-question" key={question.id}>
            <div className="answer-review-heading"><h3>Question {question.position}</h3><span className={isCorrect ? 'answer-status correct' : 'answer-status'}>{isCorrect ? 'Correct' : selectedIds.size ? 'Incorrect' : 'Unanswered'}</span></div>
            <p className="answer-review-text">{snapshot.text}</p>
            <div className="option-list">{options.map((option) => {
              const isAnswer = correctIds.has(option.id)
              const wasSelected = selectedIds.has(option.id)
              return <div className={`answer-review-option${isAnswer ? ' is-answer' : wasSelected ? ' is-wrong' : ''}`} key={option.id}>
                <span>{option.text}</span>
                <small>{isAnswer ? 'Correct answer' : wasSelected ? 'Your answer' : ''}</small>
              </div>
            })}</div>
            {snapshot.answerNotes?.length ? <details className="answer-note">
              <summary>Show answer note</summary>
              <div>{snapshot.answerNotes.map((note, index) => <p key={`${question.id}-note-${index}`}>{note}</p>)}</div>
            </details> : null}
            {snapshot.explanation && <p className="answer-explanation">{snapshot.explanation}</p>}
          </article>
        })}
      </section>}
    </main>
  )
}
