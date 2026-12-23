'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Clock3, FileQuestion } from 'lucide-react'
import { submitExam } from '@/app/actions/learning'

type AttemptQuestion = {
  id: string
  position: number
  marks: number
  questionSnapshot: unknown
  optionsSnapshot: unknown
}
type QuestionSnapshot = { text: string; type: 'single_choice' | 'multiple_choice' | 'cq'; difficulty: string }
type OptionSnapshot = { id: string; text: string; order: number }

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const remainder = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
}

export function ExamAttemptForm({ attemptId, expiresAt, questions }: { attemptId: string; expiresAt: string; questions: AttemptQuestion[] }) {
  const formRef = useRef<HTMLFormElement>(null)
  const submittedRef = useRef(false)
  const router = useRouter()
  const deadline = new Date(expiresAt).getTime()
  const [remaining, setRemaining] = useState(() => Math.max(0, Math.floor((deadline - Date.now()) / 1000)))
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    const updateTimer = () => {
      const seconds = Math.max(0, Math.floor((deadline - Date.now()) / 1000))
      setRemaining(seconds)
      if (seconds === 0 && !submittedRef.current) {
        formRef.current?.requestSubmit()
      }
    }
    updateTimer()
    const intervalId = window.setInterval(updateTimer, 1000)
    return () => window.clearInterval(intervalId)
  }, [deadline])

  useEffect(() => {
    const handlePageShow = () => router.refresh()
    window.addEventListener('pageshow', handlePageShow)
    return () => window.removeEventListener('pageshow', handlePageShow)
  }, [router])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (submittedRef.current) {
      event.preventDefault()
      return
    }
    submittedRef.current = true
    setIsSubmitting(true)
  }

  return <form action={submitExam} className="attempt-form" onSubmit={handleSubmit} ref={formRef}>
    <input name="attemptId" type="hidden" value={attemptId} />
    <div className="exam-toolbar">
      <div className="exam-toolbar-info"><span className="exam-toolbar-icon"><FileQuestion aria-hidden="true" size={18} /></span><span className="exam-toolbar-copy"><strong>Exam in progress</strong><small>{questions.length} questions</small></span></div>
      <span aria-label={`${Math.floor(remaining / 60)} minutes ${remaining % 60} seconds remaining`} className={`timer${remaining <= 60 ? ' timer-warning' : ''}`} role="timer"><Clock3 aria-hidden="true" size={17} /><span className="timer-label">Time left</span><strong>{formatTime(remaining)}</strong></span>
    </div>
    <div className="panel">
      {questions.map((question) => {
        const snapshot = question.questionSnapshot as QuestionSnapshot
        const options = question.optionsSnapshot as OptionSnapshot[]
        return <fieldset className="lesson-question" key={question.id}>
          <legend className="question-legend">Question {question.position} <span>{question.marks} marks · {snapshot.type === 'multiple_choice' ? 'Choose all that apply' : 'Choose one'}</span></legend>
          <h2>{snapshot.text}</h2>
          {snapshot.type === "cq" ? <textarea className="cq-answer" name={"question-" + question.id} maxLength={10000} placeholder="Write your answer here..." rows={8} /> : <div className="option-list">{options.map((option) => <label className="option-choice" key={option.id}><input name={"question-" + question.id} type={snapshot.type === "multiple_choice" ? "checkbox" : "radio"} value={option.id} /><span>{option.text}</span></label>)}</div>}
        </fieldset>
      })}
      {!questions.length && <p className="form-error">This exam has no published questions. Contact your teacher.</p>}
      <div className="submit-exam-row"><p aria-live="polite">{isSubmitting ? 'Submitting your answers…' : 'Answers are checked after you submit. You can’t change them afterward.'}</p><button className="button" disabled={!questions.length || isSubmitting} type="submit">{isSubmitting ? 'Submitting…' : 'Submit exam'}</button></div>
    </div>
  </form>
}
