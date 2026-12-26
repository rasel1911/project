import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, CircleHelp, GraduationCap } from 'lucide-react'
import { markLessonComplete } from '@/app/actions/learning'
import { requireSignedInUser } from '@/lib/auth/session'
import { getStudentProfile } from '@/lib/data'
import { getCourseDetailsForStudent } from '@/lib/student-queries'
import { getYouTubeVideoId } from '@/lib/youtube'
import { LessonDetailsDialog } from '@/components/courses/lesson-details-dialog'

export const dynamic = 'force-dynamic'

export default async function CourseDetailPage({ params }: { params: Promise<{ courseId: string }> }) {
  const user = await requireSignedInUser()
  const { courseId } = await params
  if (!/^[0-9a-f-]{36}$/i.test(courseId)) notFound()
  const [profile, course] = await Promise.all([getStudentProfile(user.id), getCourseDetailsForStudent(user.id, courseId)])
  if (!profile) redirect('/onboarding')
  if (!course) notFound()
  const completeCount = course.lessons.filter((lesson) => lesson.completed).length
  return (
    <main className="content">
      <Link className="back-link" href="/courses"><ArrowLeft aria-hidden="true" size={15} /> All courses</Link>
      <div className="page-heading course-detail-heading"><div><div className="eyebrow">{course.subjectName}</div><h1 className="page-title">{course.title}</h1><p className="page-subtitle">{course.description || 'Work through each lesson at your own pace.'}</p></div><span className="progress-chip">{completeCount}/{course.lessons.length} lessons</span></div>
      <section className="panel">
        <div className="panel-heading">
          <div><h2 className="panel-title">Course lessons</h2><p className="panel-caption">Mark each lesson complete as you finish it.</p></div>
          {course.academicClass && course.topicName ? (
            <Link
              className="lesson-mcq-link"
              href={`/mcq/${encodeURIComponent(course.academicClass)}?subject=${encodeURIComponent(course.subjectName)}&topic=${encodeURIComponent(course.topicName)}`}
            >
              <CircleHelp aria-hidden="true" size={15} />
              MCQ practice
              <ArrowRight aria-hidden="true" size={14} />
            </Link>
          ) : null}
        </div>
        {course.lessons.length ? <div className="lessons-list">{course.lessons.map((lesson, index) => {
          const videoId = getYouTubeVideoId(lesson.videoUrl ?? '')
          return <article className="lesson-card" key={lesson.id}>
            <div className="lesson-index">{String(index + 1).padStart(2, '0')}</div><div className="lesson-content"><LessonDetailsDialog courseTitle={course.title} subjectName={course.subjectName} courseDescription={course.description} title={lesson.title} summary={lesson.summary} content={lesson.content} videoId={videoId} /></div>
            <form action={markLessonComplete}>{lesson.completed ? <span className="completed-label"><CheckCircle2 aria-hidden="true" size={16} /> Completed</span> : <><input name="lessonId" type="hidden" value={lesson.id} /><button aria-label={`Mark ${lesson.title} complete`} className="icon-button lesson-complete" type="submit"><Circle aria-hidden="true" size={18} /></button></>}</form>
          </article>
        })}</div> : <div className="empty-state"><GraduationCap aria-hidden="true" size={22} /><strong>Lessons are on the way</strong><span>Your teacher hasn’t published lessons for this course yet.</span></div>}
      </section>
    </main>
  )
}
