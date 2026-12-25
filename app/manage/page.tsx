import { redirect } from 'next/navigation'
import { count, desc, eq, gt } from 'drizzle-orm'
import {
  BookOpenCheck,
  ChartNoAxesCombined,
  CircleAlert,
  ClipboardList,
  FileQuestion,
  GraduationCap,
  Megaphone,
  PlusCircle,
  Radio,
  UsersRound,
} from 'lucide-react'
import {
  AnnouncementForm,
  AttendanceForm,
  ClassSessionForm,
  CourseForm,
  ExamForm,
  LessonEditForm,
  LessonForm,
  QuestionEditForm,
  QuestionForm,
  QuestionJsonImportForm,
} from '@/components/dashboard/manage-forms'
import { getSignedInUser } from '@/lib/auth/session'
import { db } from '@/lib/db'
import {
  authUsers,
  batches,
  chapters,
  classSessions,
  courses,
  examAttempts,
  exams,
  lessons,
  questions,
  studentProfiles,
  subjects,
} from '@/lib/db/schema'
import { getStudentProfile } from '@/lib/data'

export const dynamic = 'force-dynamic'

export default async function ManagePage() {
  const user = await getSignedInUser()
  if (!user) redirect('/sign-in')
  const profile = await getStudentProfile(user.id)
  if (!profile) redirect('/onboarding')
  if (user.role !== 'admin') {
    return (
      <main className="content">
        <section className="panel access-panel">
          <span className="access-icon"><CircleAlert aria-hidden="true" size={22} /></span>
          <div className="eyebrow">Staff workspace</div>
          <h1 className="page-title">Management tools</h1>
          <p className="page-subtitle">This area is for platform administrators. Your current account does not have the required role.</p>
          <p className="access-help">Ask an existing platform administrator to grant your account the appropriate access.</p>
        </section>
      </main>
    )
  }

  const [
    courseRows,
    subjectRows,
    batchRows,
    chapterRows,
    questionRows,
    examRows,
    sessionRows,
    students,
    lessonRows,
    activeStudentCount,
    publishedCourseCount,
    publishedLessonCount,
    publishedQuestionCount,
    examCount,
    upcomingSessionCount,
    performanceRows,
  ] = await Promise.all([
    db.select({ id: courses.id, title: courses.title, status: courses.status, subject: subjects.name }).from(courses).innerJoin(subjects, eq(courses.subjectId, subjects.id)).orderBy(desc(courses.createdAt)).limit(20),
    db.select({ id: subjects.id, name: subjects.name, academicGroup: subjects.academicGroup }).from(subjects).orderBy(subjects.name),
    db.select({ id: batches.id, name: batches.name, courseTitle: courses.title }).from(batches).innerJoin(courses, eq(batches.courseId, courses.id)).where(eq(batches.status, 'active')).orderBy(courses.title),
    db.select({ id: chapters.id, name: chapters.name, subject: subjects.name }).from(chapters).innerJoin(subjects, eq(chapters.subjectId, subjects.id)).orderBy(subjects.name),
    db.select({ id: questions.id, questionText: questions.questionText, marks: questions.marks, negativeMarks: questions.negativeMarks, difficulty: questions.difficulty, status: questions.status, academicClass: questions.academicClass, subject: questions.subjectName, topic: questions.topicName }).from(questions).where(eq(questions.status, 'published')).orderBy(desc(questions.createdAt)).limit(100),
    db.select({ id: exams.id, title: exams.title, status: exams.status, duration: exams.durationMinutes }).from(exams).orderBy(desc(exams.createdAt)).limit(20),
    db.select({ id: classSessions.id, title: classSessions.title, startsAt: classSessions.startsAt, batchName: batches.name, courseTitle: courses.title }).from(classSessions).innerJoin(batches, eq(classSessions.batchId, batches.id)).innerJoin(courses, eq(batches.courseId, courses.id)).orderBy(desc(classSessions.startsAt)).limit(100),
    db.select({ id: studentProfiles.userId, name: authUsers.name, email: authUsers.email }).from(studentProfiles).innerJoin(authUsers, eq(studentProfiles.userId, authUsers.id)).where(eq(studentProfiles.status, 'active')).orderBy(authUsers.name).limit(250),
    db.select({ id: lessons.id, title: lessons.title, summary: lessons.summary, content: lessons.content, videoUrl: lessons.videoUrl, status: lessons.status, courseTitle: courses.title, subject: subjects.name }).from(lessons).innerJoin(courses, eq(lessons.courseId, courses.id)).innerJoin(subjects, eq(courses.subjectId, subjects.id)).orderBy(desc(lessons.createdAt)),
    db.select({ value: count() }).from(studentProfiles).where(eq(studentProfiles.status, 'active')),
    db.select({ value: count() }).from(courses).where(eq(courses.status, 'published')),
    db.select({ value: count() }).from(lessons).where(eq(lessons.status, 'published')),
    db.select({ value: count() }).from(questions).where(eq(questions.status, 'published')),
    db.select({ value: count() }).from(exams),
    db.select({ value: count() }).from(classSessions).where(gt(classSessions.startsAt, new Date())),
    db.select({ id: examAttempts.id, student: authUsers.name, exam: exams.title, score: examAttempts.totalMarks, submittedAt: examAttempts.submittedAt }).from(examAttempts).innerJoin(authUsers, eq(examAttempts.studentId, authUsers.id)).innerJoin(exams, eq(examAttempts.examId, exams.id)).where(eq(examAttempts.status, 'submitted')).orderBy(desc(examAttempts.submittedAt)).limit(20),
  ])

  const overviewStats = [
    { label: 'Active students', value: activeStudentCount[0]?.value ?? 0, note: 'Current student accounts', icon: UsersRound },
    { label: 'Published courses', value: publishedCourseCount[0]?.value ?? 0, note: 'Visible in the catalog', icon: GraduationCap },
    { label: 'Published lessons', value: publishedLessonCount[0]?.value ?? 0, note: 'Available to learners', icon: BookOpenCheck },
    { label: 'Question bank', value: publishedQuestionCount[0]?.value ?? 0, note: 'Published questions', icon: FileQuestion },
    { label: 'Exams', value: examCount[0]?.value ?? 0, note: 'Created on the platform', icon: ClipboardList },
    { label: 'Upcoming classes', value: upcomingSessionCount[0]?.value ?? 0, note: 'Scheduled sessions', icon: Radio },
  ]

  return (
    <main className="content manage-content">
      <header className="manage-hero" id="overview">
        <div>
          <div className="manage-hero-kicker"><ChartNoAxesCombined aria-hidden="true" size={15} /> Platform operations</div>
          <h1 className="manage-hero-title">Admin control center</h1>
          <p className="manage-hero-copy">Review platform activity and manage learning, assessments, and classes from one place.</p>
        </div>
        <span className="manage-admin-badge"><span aria-hidden="true" /> Administrator</span>
      </header>

      <nav className="manage-nav" aria-label="Management sections">
        <a href="#overview">Overview</a>
        <a href="#content">Teaching content</a>
        <a href="#assessments">Assessments</a>
        <a href="#classroom">Classroom</a>
        <a href="#communications">Communications</a>
        <a href="#records">Records</a>
      </nav>

      <section className="manage-stat-grid" aria-label="Platform overview">
        {overviewStats.map(({ label, value, note, icon: Icon }) => (
          <article className="manage-stat-card" key={label}>
            <div className="manage-stat-top">
              <span>{label}</span>
              <span className="manage-stat-icon"><Icon aria-hidden="true" size={17} /></span>
            </div>
            <strong>{value.toLocaleString()}</strong>
            <small>{note}</small>
          </article>
        ))}
      </section>

      <section className="manage-section" id="content">
        <div className="manage-section-heading">
          <div><span className="eyebrow">Build your catalog</span><h2>Teaching content</h2></div>
          <span>{subjectRows.length} subjects · {courseRows.length} recent courses</span>
        </div>
        <div className="manage-grid">
          <section className="panel manage-card">
            <div className="panel-heading"><div><h3 className="panel-title">Create a course</h3><p className="panel-caption">Create the subject, course, and first class together.</p></div><GraduationCap aria-hidden="true" color="var(--primary)" size={19} /></div>
            <details className="manage-form-toggle"><summary><PlusCircle aria-hidden="true" size={16} /> Open course setup</summary><CourseForm /></details>
          </section>
          <section className="panel manage-card">
            <div className="panel-heading"><div><h3 className="panel-title">Publish a lesson</h3><p className="panel-caption">Add lesson content and a course video.</p></div><BookOpenCheck aria-hidden="true" color="var(--primary)" size={19} /></div>
            <details className="manage-form-toggle"><summary><PlusCircle aria-hidden="true" size={16} /> Open lesson editor</summary><LessonForm courses={courseRows.map((course) => ({ id: course.id, title: course.title }))} /></details>
          </section>
        </div>
      </section>

      <section className="manage-section" id="assessments">
        <div className="manage-section-heading">
          <div><span className="eyebrow">Test and track learning</span><h2>Assessments</h2></div>
          <span>{questionRows.length === 100 ? '100+' : questionRows.length} questions shown · {examRows.length} recent exams</span>
        </div>
        <div className="manage-grid">
          <section className="panel manage-card">
            <div className="panel-heading"><div><h3 className="panel-title">Question bank</h3><p className="panel-caption">Write an exam-ready question or import a JSON file.</p></div><FileQuestion aria-hidden="true" color="var(--primary)" size={19} /></div>
            <details className="manage-form-toggle"><summary><PlusCircle aria-hidden="true" size={16} /> Create a question</summary>
              <QuestionForm chapters={chapterRows.map((chapter) => ({ id: chapter.id, label: `${chapter.subject} · ${chapter.name}` }))} />
              <details className="manage-import-toggle"><summary>Import questions from JSON</summary><QuestionJsonImportForm chapters={chapterRows.map((chapter) => ({ id: chapter.id, label: `${chapter.subject} · ${chapter.name}` }))} /></details>
            </details>
          </section>
          <section className="panel manage-card">
            <div className="panel-heading"><div><h3 className="panel-title">Create an exam</h3><p className="panel-caption">Choose a class, schedule, and published questions.</p></div><ClipboardList aria-hidden="true" color="var(--primary)" size={19} /></div>
            <details className="manage-form-toggle"><summary><PlusCircle aria-hidden="true" size={16} /> Open exam builder</summary><ExamForm batches={batchRows.map((batch) => ({ id: batch.id, label: `${batch.courseTitle} · ${batch.name}` }))} questions={questionRows.map((question) => ({ id: question.id, label: `${question.subject} · ${question.questionText.slice(0, 75)}`, marks: question.marks }))} /></details>
          </section>
        </div>
      </section>

      <section className="manage-section" id="classroom">
        <div className="manage-section-heading">
          <div><span className="eyebrow">Coordinate your classes</span><h2>Classroom</h2></div>
          <span>{batchRows.length} active classes · {sessionRows.length} recent sessions</span>
        </div>
        <div className="manage-grid">
          <section className="panel manage-card">
            <div className="panel-heading"><div><h3 className="panel-title">Schedule a class</h3><p className="panel-caption">Set a time, location, and optional meeting link.</p></div><Radio aria-hidden="true" color="var(--primary)" size={19} /></div>
            <details className="manage-form-toggle"><summary><PlusCircle aria-hidden="true" size={16} /> Schedule a session</summary><ClassSessionForm batches={batchRows.map((batch) => ({ id: batch.id, label: `${batch.courseTitle} · ${batch.name}` }))} /></details>
          </section>
          <section className="panel manage-card">
            <div className="panel-heading"><div><h3 className="panel-title">Record attendance</h3><p className="panel-caption">Save a student’s status for a class session.</p></div><UsersRound aria-hidden="true" color="var(--primary)" size={19} /></div>
            <details className="manage-form-toggle"><summary><PlusCircle aria-hidden="true" size={16} /> Take attendance</summary><AttendanceForm sessions={sessionRows.map((session) => ({ id: session.id, label: `${session.courseTitle} · ${session.title} · ${session.startsAt.toLocaleDateString()}` }))} students={students.map((student) => ({ id: student.id, label: `${student.name} · ${student.email}` }))} /></details>
          </section>
        </div>
      </section>

      <section className="manage-section" id="communications">
        <div className="manage-section-heading">
          <div><span className="eyebrow">Keep learners informed</span><h2>Communications</h2></div>
        </div>
        <section className="panel manage-card manage-communication-card">
          <div className="panel-heading"><div><h3 className="panel-title">Share an update</h3><p className="panel-caption">Publish an announcement for students.</p></div><Megaphone aria-hidden="true" color="var(--primary)" size={19} /></div>
          <details className="manage-form-toggle"><summary><PlusCircle aria-hidden="true" size={16} /> Write an announcement</summary><AnnouncementForm /></details>
        </section>
      </section>

      <section className="manage-section" id="records">
        <div className="manage-section-heading">
          <div><span className="eyebrow">Review recent activity</span><h2>Records and performance</h2></div>
        </div>
        <section className="panel manage-table">
          <div className="panel-heading"><div><h3 className="panel-title">Student performance</h3><p className="panel-caption">Latest submitted exam attempts.</p></div><span className="pill">{performanceRows.length} recent</span></div>
          {performanceRows.length ? <div className="table-wrap"><table className="table"><thead><tr><th>Student</th><th>Exam</th><th>Score</th><th>Submitted</th></tr></thead><tbody>{performanceRows.map((row) => <tr key={row.id}><td>{row.student}</td><td>{row.exam}</td><td>{row.score ?? 'Pending'}</td><td>{row.submittedAt ? new Date(row.submittedAt).toLocaleDateString() : '-'}</td></tr>)}</tbody></table></div> : <div className="empty-state"><span>No submitted exams yet.</span></div>}
        </section>
        <section className="panel manage-table">
          <div className="panel-heading"><div><h3 className="panel-title">Published courses</h3><p className="panel-caption">The 20 most recently created courses.</p></div><span className="pill">{courseRows.length} shown</span></div>
          {courseRows.length ? <div className="table-wrap"><table className="table"><thead><tr><th>Course</th><th>Subject</th><th>Status</th></tr></thead><tbody>{courseRows.map((course) => <tr key={course.id}><td>{course.title}</td><td>{course.subject}</td><td><span className="pill">{course.status}</span></td></tr>)}</tbody></table></div> : <div className="empty-state"><span>Your course catalog is empty. Create a course to get started.</span></div>}
        </section>
        <section className="panel manage-table">
          <div className="panel-heading"><div><h3 className="panel-title">Manage lessons</h3><p className="panel-caption">Edit lesson details or permanently remove a lesson.</p></div><span className="pill">{lessonRows.length} lessons</span></div>
          {lessonRows.length ? <div className="table-wrap"><table className="table"><thead><tr><th>Lesson</th><th>Course</th><th>Status</th><th>Actions</th></tr></thead><tbody>{lessonRows.map((lesson) => <tr key={lesson.id}><td>{lesson.title}</td><td>{lesson.subject} · {lesson.courseTitle}</td><td><span className="pill">{lesson.status}</span></td><td><LessonEditForm lesson={lesson} /></td></tr>)}</tbody></table></div> : <div className="empty-state"><span>No lessons have been created yet.</span></div>}
        </section>
        <section className="panel manage-table">
          <div className="panel-heading"><div><h3 className="panel-title">Question bank controls</h3><p className="panel-caption">Edit or remove published questions.</p></div><span className="pill">{questionRows.length === 100 ? '100+' : questionRows.length} shown</span></div>
          {questionRows.length ? questionRows.map((question) => <div className="course-row manage-question-row" key={question.id}><span className="course-info"><span className="course-name">{question.questionText}</span><span className="course-meta">{question.academicClass.toUpperCase()} · {question.subject} · {question.topic} · {question.marks} marks</span></span><QuestionEditForm question={question} /></div>) : <div className="empty-state"><span>No published questions yet. Add one in the assessments section.</span></div>}
        </section>
      </section>
    </main>
  )
}
