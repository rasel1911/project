'use client'

import { useMemo, useState } from 'react'
import { FileQuestion } from 'lucide-react'

type CatalogItem = {
  subjectId: string
  subjectName: string
  academicClass: string
  topicName: string
}

type Props = {
  catalog: CatalogItem[]
  action: (formData: FormData) => void
}

export default function PracticeExamForm({ catalog, action }: Props) {
  const [academicClass, setAcademicClass] = useState('all')
  const [subjectId, setSubjectId] = useState('all')
  const [topicName, setTopicName] = useState('all')

  const subjects = useMemo(() => {
    const filtered = catalog.filter((item) => academicClass === 'all' || item.academicClass === academicClass)
    return [...new Map(filtered.map((item) => [item.subjectId, item])).values()]
  }, [catalog, academicClass])

  const topics = useMemo(() => {
    const filtered = catalog.filter((item) =>
      (academicClass === 'all' || item.academicClass === academicClass)
      && (subjectId === 'all' || item.subjectId === subjectId)
    )
    return [...new Set(filtered.map((item) => item.topicName))].sort()
  }, [catalog, academicClass, subjectId])

  const changeClass = (value: string) => {
    setAcademicClass(value)
    setSubjectId('all')
    setTopicName('all')
  }

  const changeSubject = (value: string) => {
    setSubjectId(value)
    setTopicName('all')
  }

  return (
    <form action={action} className="form-shell">
      <div className="split-fields">
        <div className="field">
          <label htmlFor="academicClass">Class</label>
          <select id="academicClass" name="academicClass" value={academicClass} onChange={(event) => changeClass(event.target.value)}>
            <option value="all">All classes</option>
            <option value="ssc">SSC</option>
            <option value="hsc">HSC</option>
            <option value="admission">Admission</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="subjectId">Subject</label>
          <select id="subjectId" name="subjectId" value={subjectId} onChange={(event) => changeSubject(event.target.value)}>
            <option value="all">All subjects</option>
            {subjects.map((subject) => <option key={subject.subjectId} value={subject.subjectId}>{subject.subjectName}</option>)}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="topicName">Topic</label>
        <select id="topicName" name="topicName" value={topicName} onChange={(event) => setTopicName(event.target.value)}>
          <option value="all">All topics</option>
          {topics.map((topic) => <option key={topic} value={topic}>{topic}</option>)}
        </select>
      </div>
      <div className="split-fields">
        <div className="field">
          <label htmlFor="questionCount">Number of questions</label>
          <input defaultValue="10" id="questionCount" max="100" min="1" name="questionCount" required type="number" />
          <span className="field-hint">Choose between 1 and 100.</span>
        </div>
        <div className="field">
          <label htmlFor="durationMinutes">Time limit (minutes)</label>
          <input defaultValue="20" id="durationMinutes" max="240" min="1" name="durationMinutes" required type="number" />
          <span className="field-hint">Set a limit from 1 to 240 minutes.</span>
        </div>
      </div>
      <button className="button" type="submit">Create practice exam <FileQuestion aria-hidden="true" size={15} /></button>
    </form>
  )
}
