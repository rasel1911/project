import { redirect } from 'next/navigation'
import { and, desc, eq } from 'drizzle-orm'
import { BookOpenCheck, CircleAlert, GraduationCap, Megaphone, PlusCircle } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { AnnouncementForm, AttendanceForm, ClassSessionForm, CourseForm, ExamForm, LessonForm, QuestionEditForm, QuestionForm, QuestionJsonImportForm } from '@/components/dashboard/manage-forms'
import { getSignedInUser } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { authUsers, batches, chapters, classSessions, courses, examAttempts, exams, questions, studentProfiles, subjects } from '@/lib/db/schema'
import { getStudentProfile } from '@/lib/data'

export const dynamic = 'force-dynamic'

export default async function ManagePage() {
  const user = await getSignedInUser()
  if (!user) redirect('/sign-in')
  const profile = await getStudentProfile(user.id)
  if (!profile) redirect('/onboarding')
  if (user.role !== 'admin') return <DashboardLayout user={user} studentCode={profile.studentCode}><main className="content"><section className="panel access-panel"><span className="access-icon"><CircleAlert aria-hidden="true" size={22} /></span><div className="eyebrow">Staff workspace</div><h1 className="page-title">Management tools</h1><p className="page-subtitle">This area is for platform administrators. Your current account does not have the required role.</p><p className="access-help">Ask an existing platform administrator to grant your account the appropriate access.</p></section></main></DashboardLayout>

  const [courseRows, subjectRows, batchRows, chapterRows, questionRows, examRows, sessionRows, students] = await Promise.all([
    db.select({ id: courses.id, title: courses.title, status: courses.status, subject: subjects.name }).from(courses).innerJoin(subjects, eq(courses.subjectId, subjects.id)).orderBy(desc(courses.createdAt)).limit(20),
    db.select({ id: subjects.id, name: subjects.name, academicGroup: subjects.academicGroup }).from(subjects).orderBy(subjects.name),
    db.select({ id: batches.id, name: batches.name, courseTitle: courses.title }).from(batches).innerJoin(courses, eq(batches.courseId, courses.id)).where(eq(batches.status, 'active')).orderBy(courses.title),
    db.select({ id: chapters.id, name: chapters.name, subject: subjects.name }).from(chapters).innerJoin(subjects, eq(chapters.subjectId, subjects.id)).orderBy(subjects.name),
    db.select({ id: questions.id, questionText: questions.questionText, marks: questions.marks, negativeMarks: questions.negativeMarks, difficulty: questions.difficulty, status: questions.status, subject: subjects.name }).from(questions).innerJoin(chapters, eq(questions.chapterId, chapters.id)).innerJoin(subjects, eq(chapters.subjectId, subjects.id)).where(eq(questions.status, 'published')).orderBy(desc(questions.createdAt)).limit(100),
    db.select({ id: exams.id, title: exams.title, status: exams.status, duration: exams.durationMinutes }).from(exams).orderBy(desc(exams.createdAt)).limit(20),
    db.select({ id: classSessions.id, title: classSessions.title, startsAt: classSessions.startsAt, batchName: batches.name, courseTitle: courses.title }).from(classSessions).innerJoin(batches, eq(classSessions.batchId, batches.id)).innerJoin(courses, eq(batches.courseId, courses.id)).orderBy(desc(classSessions.startsAt)).limit(100),
    db.select({ id: studentProfiles.userId, name: authUsers.name, email: authUsers.email }).from(studentProfiles).innerJoin(authUsers, eq(studentProfiles.userId, authUsers.id)).where(eq(studentProfiles.status, 'active')).orderBy(authUsers.name).limit(250),
  ])
  const performanceRows = await db.select({ id: examAttempts.id, student: authUsers.name, exam: exams.title, score: examAttempts.totalMarks, submittedAt: examAttempts.submittedAt }).from(examAttempts).innerJoin(authUsers, eq(examAttempts.studentId, authUsers.id)).innerJoin(exams, eq(examAttempts.examId, exams.id)).where(eq(examAttempts.status, 'submitted')).orderBy(desc(examAttempts.submittedAt)).limit(20)
  return <DashboardLayout user={user} studentCode={profile.studentCode}>
    <main className="content">
      <div className="page-heading"><div><div className="eyebrow">Platform operations</div><h1 className="page-title">Teaching workspace</h1><p className="page-subtitle">Publish courses, build exams, take attendance, and share announcements.</p></div><span className="pill">Administrator</span></div>
      <section className="panel manage-table"><div className="panel-heading"><div><h2 className="panel-title">Student performance</h2><p className="panel-caption">Recent submitted exam attempts.</p></div><span className="pill">{performanceRows.length} submissions</span></div>{performanceRows.length ? <div className="table-wrap"><table className="table"><thead><tr><th>Student</th><th>Exam</th><th>Score</th><th>Submitted</th></tr></thead><tbody>{performanceRows.map((row) => <tr key={row.id}><td>{row.student}</td><td>{row.exam}</td><td>{row.score ?? 'Pending'}</td><td>{row.submittedAt ? new Date(row.submittedAt).toLocaleDateString() : '-'}</td></tr>)}</tbody></table></div> : <div className="empty-state"><span>No submitted exams yet.</span></div>}</section>
      <div className="manage-grid">
        <section className="panel manage-card"><div className="panel-heading"><div><h2 className="panel-title">Create a course</h2><p className="panel-caption">Creates a subject, first chapter, course, and class.</p></div><GraduationCap aria-hidden="true" color="var(--primary)" size={19} /></div><CourseForm /></section>
        <section className="panel manage-card"><div className="panel-heading"><div><h2 className="panel-title">Publish a lesson</h2><p className="panel-caption">Add lesson notes to a published course.</p></div><BookOpenCheck aria-hidden="true" color="var(--primary)" size={19} /></div><LessonForm courses={courseRows.map((course) => ({ id: course.id, title: course.title }))} /></section>
        <section className="panel manage-card"><div className="panel-heading"><div><h2 className="panel-title">Question bank</h2><p className="panel-caption">Create exam-ready multiple-choice questions.</p></div><PlusCircle aria-hidden="true" color="var(--primary)" size={19} /></div><QuestionForm chapters={chapterRows.map((chapter) => ({ id: chapter.id, label: `${chapter.subject} · ${chapter.name}` }))} /><details><summary>Import questions from JSON</summary><QuestionJsonImportForm chapters={chapterRows.map((chapter) => ({ id: chapter.id, label: `${chapter.subject} · ${chapter.name}` }))} /></details></section>
        <section className="panel manage-card"><div className="panel-heading"><div><h2 className="panel-title">Create an exam</h2><p className="panel-caption">Assign published questions to a class.</p></div><BookOpenCheck aria-hidden="true" color="var(--primary)" size={19} /></div><ExamForm batches={batchRows.map((batch) => ({ id: batch.id, label: `${batch.courseTitle} · ${batch.name}` }))} questions={questionRows.map((question) => ({ id: question.id, label: `${question.subject} · ${question.questionText.slice(0, 75)}`, marks: question.marks }))} /></section>
        <section className="panel manage-card"><div className="panel-heading"><div><h2 className="panel-title">Schedule a class</h2><p className="panel-caption">Create a class session and meeting details.</p></div><BookOpenCheck aria-hidden="true" color="var(--primary)" size={19} /></div><ClassSessionForm batches={batchRows.map((batch) => ({ id: batch.id, label: `${batch.courseTitle} · ${batch.name}` }))} /></section>
        <section className="panel manage-card"><div className="panel-heading"><div><h2 className="panel-title">Record attendance</h2><p className="panel-caption">Attendance records are private to each student.</p></div><GraduationCap aria-hidden="true" color="var(--primary)" size={19} /></div><AttendanceForm sessions={sessionRows.map((session) => ({ id: session.id, label: `${session.courseTitle} · ${session.title} · ${session.startsAt.toLocaleDateString()}` }))} students={students.map((student) => ({ id: student.id, label: `${student.name} · ${student.email}` }))} /></section>
        <section className="panel manage-card"><div className="panel-heading"><div><h2 className="panel-title">Share an update</h2><p className="panel-caption">Publish an announcement for all students.</p></div><Megaphone aria-hidden="true" color="var(--primary)" size={19} /></div><AnnouncementForm /></section>
      </div>
      <section className="panel manage-table"><div className="panel-heading"><div><h2 className="panel-title">Published courses</h2><p className="panel-caption">The latest courses available in the student catalog.</p></div><span className="pill">{courseRows.length} courses</span></div>
        {courseRows.length ? <div className="table-wrap"><table className="table"><thead><tr><th>Course</th><th>Subject</th><th>Status</th></tr></thead><tbody>{courseRows.map((course) => <tr key={course.id}><td>{course.title}</td><td>{course.subject}</td><td><span className="pill">{course.status}</span></td></tr>)}</tbody></table></div> : <div className="empty-state"><span>Your course catalog is empty. Create a course to get started.</span></div>}
        <section className="panel manage-table"><div className="panel-heading"><div><h2 className="panel-title">Question bank controls</h2><p className="panel-caption">Edit or remove published questions.</p></div></div>{questionRows.map((question) => <div className="course-row" key={question.id}><span className="course-info"><span className="course-name">{question.questionText}</span><span className="course-meta">{question.subject} · {question.marks} marks</span></span><QuestionEditForm question={question} /></div>)}</section>
        <p className="manage-counts">{subjectRows.length} subjects · {batchRows.length} active classes · {questionRows.length} published questions · {examRows.length} exams</p>
      </section>
    </main>
  </DashboardLayout>
}
