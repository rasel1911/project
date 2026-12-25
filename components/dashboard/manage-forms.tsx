'use client'

import { useActionState, useId, useState } from 'react'
import { createAnnouncementAction, createClassSessionAction, createCourseAction, createExamAction, createLessonAction, createQuestionAction, deleteLessonAction, deleteQuestionAction, importQuestionsJsonAction, recordAttendanceAction, updateLessonAction, updateQuestionAction, type ActionState } from '@/app/actions/management'

const initialState: ActionState = {}
function Feedback({ state }: { state: ActionState }) {
  if (state.error) return <p className="form-error" role="alert">{state.error}</p>
  if (state.message) return <p className="form-success" role="status">{state.message}</p>
  return null
}

export function CourseForm() {
  const [state, action, pending] = useActionState(createCourseAction, initialState)
  const [subject, setSubject] = useState('Physics')
  return <form action={action} className="form-shell">
    <div className="field"><label htmlFor="academicClass">Class</label><select defaultValue="hsc" id="academicClass" name="academicClass" required><option value="ssc">SSC</option><option value="hsc">HSC</option><option value="admission">Admission</option></select></div>
    <div className="field"><label htmlFor="subjectName">Subject</label><select id="subjectName" name="subjectName" required value={subject} onChange={(event) => setSubject(event.target.value)}><option value="Physics">Physics</option><option value="Chemistry">Chemistry</option><option value="Mathematics">Mathematics</option><option value="Biology">Biology</option><option value="Bangla">Bangla</option><option value="English">English</option><option value="ICT">ICT</option><option value="Other">Other</option></select></div>
    {subject === 'Other' && <div className="field"><label htmlFor="otherSubjectName">Other subject name</label><input id="otherSubjectName" maxLength={100} minLength={2} name="otherSubjectName" placeholder="General Knowledge" required /></div>}
    <div className="field"><label htmlFor="topicName">Topic</label><input id="topicName" maxLength={120} minLength={2} name="topicName" placeholder="Vectors and their applications" required /></div>
    <div className="field"><label htmlFor="academicGroup">Study group</label><select defaultValue="science" id="academicGroup" name="academicGroup"><option value="science">Science</option><option value="business">Business studies</option><option value="humanities">Humanities</option><option value="all">All groups</option></select></div>
    <div className="field"><label htmlFor="title">Course title</label><input id="title" maxLength={120} minLength={3} name="title" placeholder="HSC Physics · First Paper" required /></div>
    <div className="field"><label htmlFor="description">Description</label><textarea id="description" maxLength={1000} name="description" placeholder="What students will learn" /></div>
    <div className="field"><label htmlFor="batchName">First class</label><input id="batchName" maxLength={80} minLength={2} name="batchName" placeholder="HSC 2027 · Morning" required /></div>
    <Feedback state={state} /><button className="button" disabled={pending} type="submit">{pending ? 'Creating…' : 'Create course and class'}</button>
  </form>
}

export function LessonForm({ courses }: { courses: { id: string; title: string }[] }) {
  const [state, action, pending] = useActionState(createLessonAction, initialState)
  return <form action={action} className="form-shell">
    <div className="field"><label htmlFor="lesson-course">Course</label><select defaultValue="" id="lesson-course" name="courseId" required><option disabled value="">Select a course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></div>
    <div className="field"><label htmlFor="lesson-title">Lesson title</label><input id="lesson-title" maxLength={160} minLength={3} name="title" placeholder="Vectors and their applications" required /></div>
    <div className="field"><label htmlFor="lesson-summary">Short summary</label><input id="lesson-summary" maxLength={500} name="summary" placeholder="A brief introduction" /></div>
    <div className="field"><label htmlFor="lesson-content">Lesson content</label><textarea id="lesson-content" maxLength={20000} name="content" placeholder="Write the lesson content here" /></div>
    <div className="field"><label htmlFor="lesson-video-url">YouTube video link</label><input id="lesson-video-url" maxLength={500} name="videoUrl" placeholder="https://www.youtube.com/watch?v=…" required type="url" /><span className="field-hint">Students can watch the video directly in the course.</span></div>
    <Feedback state={state} /><button className="button" disabled={pending || !courses.length} type="submit">{pending ? 'Saving…' : 'Publish lesson'}</button>
  </form>
}

export function LessonEditForm({ lesson }: { lesson: { id: string; title: string; summary: string | null; content: string | null; videoUrl: string | null } }) {
  const [state, action, pending] = useActionState(updateLessonAction, initialState)
  const [deleteState, deleteAction, deletePending] = useActionState(deleteLessonAction, initialState)
  const fieldId = useId()
  return <details className="lesson-edit-details">
    <summary>Edit lesson</summary>
    <form action={action} className="form-shell">
      <input name="lessonId" type="hidden" value={lesson.id} />
      <div className="field"><label htmlFor={`${fieldId}-title`}>Lesson title</label><input defaultValue={lesson.title} id={`${fieldId}-title`} maxLength={160} minLength={3} name="title" required /></div>
      <div className="field"><label htmlFor={`${fieldId}-summary`}>Short summary</label><input defaultValue={lesson.summary ?? ''} id={`${fieldId}-summary`} maxLength={500} name="summary" /></div>
      <div className="field"><label htmlFor={`${fieldId}-content`}>Lesson content</label><textarea defaultValue={lesson.content ?? ''} id={`${fieldId}-content`} maxLength={20000} name="content" /></div>
      <div className="field"><label htmlFor={`${fieldId}-video`}>YouTube video link</label><input defaultValue={lesson.videoUrl ?? ''} id={`${fieldId}-video`} maxLength={500} name="videoUrl" type="url" /></div>
      <Feedback state={state} />
      <button className="button button-small" disabled={pending} type="submit">{pending ? 'Saving…' : 'Save changes'}</button>
    </form>
    <form
      action={deleteAction}
      className="form-shell lesson-delete-form"
      onSubmit={(event) => {
        if (!window.confirm('Permanently delete this lesson and its student completion records?')) event.preventDefault()
      }}
    >
      <input name="lessonId" type="hidden" value={lesson.id} />
      <p className="field-hint">Deleting this lesson also removes its student completion records.</p>
      <Feedback state={deleteState} />
      <button className="button button-small lesson-delete-button" disabled={deletePending} type="submit">{deletePending ? 'Deleting…' : 'Delete lesson'}</button>
    </form>
  </details>
}

export function QuestionForm({ chapters }: { chapters: { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState(createQuestionAction, initialState)
  return <form action={action} className="form-shell">
    <div className="field"><label htmlFor="question-class">Class</label><select defaultValue="hsc" id="question-class" name="class" required><option value="ssc">SSC</option><option value="hsc">HSC</option><option value="admission">Admission</option></select></div>
    <div className="field"><label htmlFor="question-chapter">Chapter</label><select defaultValue="" id="question-chapter" name="chapterId" required><option disabled value="">Select a chapter</option>{chapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{chapter.label}</option>)}</select></div>
    <div className="field"><label htmlFor="question-text">Question</label><textarea id="question-text" maxLength={2000} minLength={5} name="questionText" placeholder="Write a clear, exam-style question" required /></div>
    <div className="field"><label htmlFor="question-type">Answer type</label><select defaultValue="single_choice" id="question-type" name="questionType"><option value="single_choice">Choose one answer</option><option value="multiple_choice">Choose all that apply</option><option value="cq">Creative question (written answer)</option></select></div>
    {[1, 2, 3, 4].map((index) => <div className="field option-entry" key={index}><label htmlFor={`option${index}`}>Option {index}{index < 3 ? ' *' : ' (optional)'}</label><div className="option-input-row"><input id={`option${index}`} maxLength={500} minLength={1} name={`option${index}`} placeholder={`Answer option ${index}`} /><label className="correct-check"><input name={`correct${index}`} type="checkbox" /> Correct</label></div></div>)}
    <div className="field"><label htmlFor="question-answer-note">Answer note <span className="field-hint">(optional, multiple-choice only)</span></label><textarea id="question-answer-note" maxLength={2000} name="answerNote" placeholder="Add a note about the correct answer" /></div>
    <div className="split-fields"><div className="field"><label htmlFor="marks">Marks</label><input defaultValue="1" id="marks" max="100" min="0.1" name="marks" required step="0.1" type="number" /></div><div className="field"><label htmlFor="negativeMarks">Penalty</label><input defaultValue="0" id="negativeMarks" max="100" min="0" name="negativeMarks" required step="0.1" type="number" /></div></div>
    <div className="field"><label htmlFor="difficulty">Difficulty</label><select defaultValue="medium" id="difficulty" name="difficulty"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></div>
    <Feedback state={state} /><button className="button" disabled={pending || !chapters.length} type="submit">{pending ? 'Saving…' : 'Add question'}</button>
  </form>
}

export function QuestionJsonImportForm({ chapters }: { chapters: { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState(importQuestionsJsonAction, initialState)
  return <form action={action} className="form-shell">
    <div className="field"><label htmlFor="question-json-class">Class for imported questions</label><select defaultValue="hsc" id="question-json-class" name="class" required><option value="ssc">SSC</option><option value="hsc">HSC</option><option value="admission">Admission</option></select></div>
    <div className="field"><label htmlFor="question-json-chapter">Chapter for imported questions</label><select defaultValue="" id="question-json-chapter" name="chapterId" required><option disabled value="">Select a chapter</option>{chapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{chapter.label}</option>)}</select></div>
    <div className="field"><label htmlFor="question-json-file">Question JSON file</label><input accept=".json,application/json" id="question-json-file" name="file" required type="file" /><span className="field-hint">Upload a single question object or an array of question objects. Imported questions are worth 1 mark and set to medium difficulty.</span></div>
    <Feedback state={state} /><button className="button" disabled={pending || !chapters.length} type="submit">{pending ? 'Importing…' : 'Import questions'}</button>
  </form>
}

export function ExamForm({ batches, questions }: { batches: { id: string; label: string }[]; questions: { id: string; label: string; marks: number }[] }) {
  const [state, action, pending] = useActionState(createExamAction, initialState)
  return <form action={action} className="form-shell">
    <div className="field"><label htmlFor="exam-title">Exam title</label><input id="exam-title" maxLength={120} minLength={3} name="title" placeholder="Physics · Practice set 1" required /></div>
    <div className="field"><label htmlFor="exam-description">Instructions</label><textarea id="exam-description" maxLength={1000} name="description" placeholder="Optional exam instructions" /></div>
    <div className="field"><label htmlFor="exam-batch">Assign to class</label><select defaultValue="" id="exam-batch" name="batchId" required><option disabled value="">Select a class</option>{batches.map((batch) => <option key={batch.id} value={batch.id}>{batch.label}</option>)}</select></div>
    <div className="split-fields"><div className="field"><label htmlFor="duration">Duration (minutes)</label><input defaultValue="30" id="duration" max="300" min="1" name="durationMinutes" required type="number" /></div><div className="field"><label htmlFor="max-attempts">Allowed attempts</label><input defaultValue="1" id="max-attempts" max="5" min="1" name="maxAttempts" required type="number" /></div></div>
    <div className="field"><label htmlFor="starts-at">Scheduled start <span className="field-hint">(leave blank for practice)</span></label><input id="starts-at" name="startsAt" type="datetime-local" /></div>
    <fieldset className="question-picker"><legend>Choose questions · {questions.length} available</legend>{questions.length ? <div className="question-picker-list">{questions.map((question) => <label className="picker-item" key={question.id}><input name="questionIds" type="checkbox" value={question.id} /><span>{question.label}<small>{question.marks} marks</small></span></label>)}</div> : <p className="field-hint">Add published questions first.</p>}</fieldset>
    <Feedback state={state} /><button className="button" disabled={pending || !batches.length || !questions.length} type="submit">{pending ? 'Publishing…' : 'Publish exam'}</button>
  </form>
}

export function ClassSessionForm({ batches }: { batches: { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState(createClassSessionAction, initialState)
  return <form action={action} className="form-shell">
    <div className="field"><label htmlFor="session-batch">Class</label><select defaultValue="" id="session-batch" name="batchId" required><option disabled value="">Select a class</option>{batches.map((batch) => <option key={batch.id} value={batch.id}>{batch.label}</option>)}</select></div>
    <div className="field"><label htmlFor="session-title">Session title</label><input id="session-title" maxLength={120} minLength={3} name="title" placeholder="Weekly live class" required /></div>
    <div className="field"><label htmlFor="session-start">Starts at</label><input id="session-start" name="startsAt" required type="datetime-local" /></div>
    <div className="field"><label htmlFor="session-end">Ends at</label><input id="session-end" name="endsAt" type="datetime-local" /></div>
    <div className="field"><label htmlFor="session-location">Location</label><input id="session-location" maxLength={160} name="location" placeholder="Room or online" /></div>
    <div className="field"><label htmlFor="session-url">Secure meeting link</label><input id="session-url" maxLength={500} name="meetingUrl" placeholder="https://…" type="url" /></div>
    <Feedback state={state} /><button className="button" disabled={pending || !batches.length} type="submit">{pending ? 'Scheduling…' : 'Schedule session'}</button>
  </form>
}

export function AttendanceForm({ sessions, students }: { sessions: { id: string; label: string }[]; students: { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState(recordAttendanceAction, initialState)
  return <form action={action} className="form-shell">
    <div className="field"><label htmlFor="attendance-session">Class session</label><select defaultValue="" id="attendance-session" name="sessionId" required><option disabled value="">Select a session</option>{sessions.map((session) => <option key={session.id} value={session.id}>{session.label}</option>)}</select></div>
    <div className="field"><label htmlFor="attendance-student">Student</label><select defaultValue="" id="attendance-student" name="studentId" required><option disabled value="">Select a student</option>{students.map((student) => <option key={student.id} value={student.id}>{student.label}</option>)}</select></div>
    <div className="field"><label htmlFor="attendance-status">Status</label><select defaultValue="present" id="attendance-status" name="status"><option value="present">Present</option><option value="late">Late</option><option value="absent">Absent</option><option value="excused">Excused</option></select></div>
    <Feedback state={state} /><button className="button" disabled={pending || !sessions.length || !students.length} type="submit">{pending ? 'Saving…' : 'Save attendance'}</button>
  </form>
}

export function AnnouncementForm() {
  const [state, action, pending] = useActionState(createAnnouncementAction, initialState)
  return <form action={action} className="form-shell">
    <div className="field"><label htmlFor="announcement-title">Title</label><input id="announcement-title" maxLength={120} minLength={3} name="title" placeholder="Class schedule update" required /></div>
    <div className="field"><label htmlFor="announcement-body">Message</label><textarea id="announcement-body" maxLength={2000} minLength={3} name="body" placeholder="Share an update with all students" required /></div>
    <Feedback state={state} /><button className="button" disabled={pending} type="submit">{pending ? 'Publishing…' : 'Publish announcement'}</button>
  </form>
}


export function QuestionEditForm({ question }: { question: { id: string; questionText: string; difficulty: string; marks: number; negativeMarks: number; status: string; academicClass: string } }) {
  const [state, action, pending] = useActionState(updateQuestionAction, initialState)
  return <details><summary>Edit question</summary><form action={action} className="form-shell"><input name="questionId" type="hidden" value={question.id} /><div className="field"><label>Question</label><textarea defaultValue={question.questionText} name="questionText" required /></div><div className="field"><label>Class</label><select defaultValue={question.academicClass} name="class"><option value="ssc">SSC</option><option value="hsc">HSC</option><option value="admission">Admission</option></select></div><div className="split-fields"><div className="field"><label>Difficulty</label><select defaultValue={question.difficulty} name="difficulty"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></div><div className="field"><label>Status</label><select defaultValue={question.status} name="status"><option value="published">Published</option><option value="draft">Draft</option><option value="archived">Archived</option></select></div></div><Feedback state={state} /><button className="button button-small" disabled={pending} type="submit">Save</button><button className="button button-small secondary" formAction={deleteQuestionAction} type="submit">Delete</button></form></details>
}
