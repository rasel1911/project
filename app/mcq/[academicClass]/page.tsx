import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, CircleHelp } from 'lucide-react'
import { requireSignedInUser } from '@/lib/auth/session'
import { getMcqQuestionsForTopic, getMcqTopicCatalog, questionBankClasses } from '@/lib/mcq-queries'

export const dynamic = 'force-dynamic'

type SearchParams = Promise<{ subject?: string | string[]; topic?: string | string[] }>

export default async function McqClassPage({
  params,
  searchParams,
}: {
  params: Promise<{ academicClass: string }>
  searchParams: SearchParams
}) {
  await requireSignedInUser()
  const [{ academicClass }, filters] = await Promise.all([params, searchParams])
  const studyClass = questionBankClasses.find((item) => item.value === academicClass)
  if (!studyClass) notFound()

  const catalog = await getMcqTopicCatalog(studyClass.value)
  const subject = typeof filters.subject === 'string' ? filters.subject : null
  const topic = typeof filters.topic === 'string' ? filters.topic : null
  const selectedTopic = subject && topic
    ? catalog.find((item) => item.subject === subject && item.topic === topic)
    : null
  if (topic && !selectedTopic) notFound()
  if (subject && !catalog.some((item) => item.subject === subject)) notFound()

  const questions = selectedTopic
    ? await getMcqQuestionsForTopic(studyClass.value, selectedTopic.subject, selectedTopic.topic)
    : []
  const subjects = [...new Set(catalog.map((item) => item.subject))]

  return (
    <main className="content mcq-page">
      <Link className="back-link" href="/mcq"><ArrowLeft aria-hidden="true" size={15} /> All classes</Link>
      <section className="mcq-class-banner">
        <div className="mcq-class-banner-icon"><BookOpen aria-hidden="true" size={24} /></div>
        <div>
          <span className="eyebrow">{studyClass.label} question bank</span>
          <h1>{selectedTopic ? selectedTopic.topic : `Explore ${studyClass.label} topics`}</h1>
          <p>{selectedTopic
            ? `${selectedTopic.subject} · ${studyClass.label} · ${questions.length} questions`
            : 'Choose a subject and topic to browse published multiple-choice questions.'}</p>
        </div>
        <span className="mcq-step">02 <span>/ 03</span></span>
      </section>

      {selectedTopic ? (
        <section className="mcq-reader">
          <nav className="mcq-breadcrumb" aria-label="Breadcrumb">
            <Link href="/mcq">Question bank</Link><ChevronRight aria-hidden="true" size={14} />
            <Link href={`/mcq/${studyClass.value}`}>{studyClass.label}</Link><ChevronRight aria-hidden="true" size={14} />
            <Link href={`/mcq/${studyClass.value}?subject=${encodeURIComponent(selectedTopic.subject)}`}>{selectedTopic.subject}</Link><ChevronRight aria-hidden="true" size={14} />
            <span>{selectedTopic.topic}</span>
          </nav>
          {questions.length ? (
            <div className="mcq-question-list">
              {questions.map((question, index) => (
                <article className="mcq-question-card" key={question.id}>
                  <div className="mcq-question-topline">
                    <span className="mcq-question-number">QUESTION {String(index + 1).padStart(2, '0')}</span>
                    <span className="mcq-question-tags"><span>{question.difficulty}</span><span>{question.marks} mark{question.marks === 1 ? '' : 's'}</span></span>
                  </div>
                  <h2>{question.questionText}</h2>
                  {question.options.length ? (
                    <ol className="mcq-options">
                      {question.options.map((option, optionIndex) => (
                        <li key={option.id}><span className="mcq-option-letter">{String.fromCharCode(65 + optionIndex)}</span><span>{option.optionText}</span></li>
                      ))}
                    </ol>
                  ) : <p className="mcq-no-options">Answer options are not available for this question.</p>}
                  {question.correctOptionIds.length ? (
                    <details className="mcq-answer">
                      <summary><CircleHelp aria-hidden="true" size={16} /> Show answer</summary>
                      <div className="mcq-answer-content">
                        <p><Check aria-hidden="true" size={16} /> Correct answer{question.correctOptionIds.length === 1 ? '' : 's'}</p>
                        <ul>
                          {question.options.filter((option) => question.correctOptionIds.includes(option.id)).map((option) => (
                            <li key={option.id}>{option.optionText}</li>
                          ))}
                        </ul>
                        {question.answerNotes.map((note, noteIndex) => <p className="mcq-answer-note" key={noteIndex}>{note}</p>)}
                      </div>
                    </details>
                  ) : <p className="mcq-no-answer">Answer key not available yet.</p>}
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state catalog-empty"><CircleHelp aria-hidden="true" size={24} /><strong>No questions in this topic</strong><span>Published questions will appear here when they are added to the bank.</span></div>
          )}
        </section>
      ) : (
        <section className="mcq-catalog" aria-label="Subjects and topics">
          <div className="mcq-selection-heading">
            <div><span className="eyebrow">Browse subjects</span><h2>{subject ? subject : 'All subjects'}</h2></div>
            <span className="mcq-step">03 <span>/ 03</span></span>
          </div>
          {catalog.length ? (
            (subject ? [subject] : subjects).map((subjectName) => {
              const topics = catalog.filter((item) => item.subject === subjectName)
              return (
                <section className="mcq-subject-group" key={subjectName}>
                  <div className="mcq-subject-heading">
                    {subject ? <h3>{subjectName}</h3> : (
                      <Link className="mcq-subject-link" href={`/mcq/${studyClass.value}?subject=${encodeURIComponent(subjectName)}`}>
                        <h3>{subjectName}</h3><ArrowRight aria-hidden="true" size={15} />
                      </Link>
                    )}
                    <span>{topics.length} topic{topics.length === 1 ? '' : 's'}</span>
                  </div>
                  <div className="mcq-topic-grid">
                    {topics.map((item) => (
                      <Link
                        className="mcq-topic-card"
                        href={`/mcq/${studyClass.value}?subject=${encodeURIComponent(item.subject)}&topic=${encodeURIComponent(item.topic)}`}
                        key={`${item.subject}-${item.topic}`}
                      >
                        <span className="mcq-topic-icon"><BookOpen aria-hidden="true" size={17} /></span>
                        <span className="mcq-topic-copy"><strong>{item.topic}</strong><small>{item.questionCount} question{item.questionCount === 1 ? '' : 's'}</small></span>
                        <ArrowRight aria-hidden="true" className="mcq-topic-arrow" size={17} />
                      </Link>
                    ))}
                  </div>
                </section>
              )
            })
          ) : (
            <div className="empty-state catalog-empty"><BookOpen aria-hidden="true" size={24} /><strong>No {studyClass.label} questions yet</strong><span>There are no published MCQ questions for this class yet. Check back soon.</span></div>
          )}
          {subject && <Link className="mcq-back-subjects" href={`/mcq/${studyClass.value}`}><ArrowLeft aria-hidden="true" size={14} /> All subjects</Link>}
        </section>
      )}
    </main>
  )
}
