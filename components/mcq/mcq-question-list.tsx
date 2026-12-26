'use client'

import { Check, CircleHelp, X } from 'lucide-react'
import { useState } from 'react'

type McqOption = {
  id: string
  optionText: string
}

type McqQuestion = {
  id: string
  questionText: string
  difficulty: string
  marks: number
  options: McqOption[]
  correctOptionIds: string[]
  answerNotes: string[]
}

export default function McqQuestionList({ questions }: { questions: McqQuestion[] }) {
  const [selectedOptionIds, setSelectedOptionIds] = useState<Record<string, string>>({})

  return (
    <div className="mcq-question-list">
      {questions.map((question, index) => (
        <article className="mcq-question-card" key={question.id}>
          <div className="mcq-question-topline">
            <span className="mcq-question-number">QUESTION {String(index + 1).padStart(2, '0')}</span>
            <span className="mcq-question-tags">
              <span>{question.difficulty}</span>
              <span>{question.marks} mark{question.marks === 1 ? '' : 's'}</span>
            </span>
          </div>
          <h2>{question.questionText}</h2>
          {question.options.length ? (
            <div className="mcq-options" role="group" aria-label={`Options for question ${index + 1}`}>
              {question.options.map((option, optionIndex) => {
                const selectedOptionId = selectedOptionIds[question.id]
                const isSelected = selectedOptionId === option.id
                const isCorrect = question.correctOptionIds.includes(option.id)
                const answerChecked = selectedOptionId !== undefined
                const stateClass = answerChecked
                  ? isCorrect
                    ? 'mcq-option-correct'
                    : isSelected
                      ? 'mcq-option-wrong'
                      : ''
                  : ''

                return (
                  <button
                    aria-pressed={isSelected}
                    className={`mcq-option ${stateClass}`}
                    disabled={answerChecked}
                    key={option.id}
                    onClick={() => setSelectedOptionIds((current) => ({ ...current, [question.id]: option.id }))}
                    type="button"
                  >
                    <span className="mcq-option-letter">{String.fromCharCode(65 + optionIndex)}</span>
                    <span className="mcq-option-text">{option.optionText}</span>
                    {answerChecked && isCorrect ? <Check aria-hidden="true" className="mcq-option-status" size={17} /> : null}
                    {answerChecked && isSelected && !isCorrect ? <X aria-hidden="true" className="mcq-option-status" size={17} /> : null}
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="mcq-no-options">Answer options are not available for this question.</p>
          )}
          {selectedOptionIds[question.id] && question.correctOptionIds.length ? (
            <div className="mcq-answer-result" aria-live="polite">
              {question.correctOptionIds.includes(selectedOptionIds[question.id]) ? (
                <p className="mcq-answer-right"><Check aria-hidden="true" size={16} /> Correct answer</p>
              ) : (
                <p className="mcq-answer-wrong"><X aria-hidden="true" size={16} /> Wrong answer</p>
              )}
              {question.answerNotes.map((note, noteIndex) => (
                <p className="mcq-answer-note" key={noteIndex}>{note}</p>
              ))}
            </div>
          ) : !question.correctOptionIds.length ? (
            <p className="mcq-no-answer">Answer key not available yet.</p>
          ) : null}
        </article>
      ))}
    </div>
  )
}
