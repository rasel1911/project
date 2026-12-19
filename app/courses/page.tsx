import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowRight, BookOpen, CheckCircle2, GraduationCap } from 'lucide-react'
import { enrollInCourse } from '@/app/actions/learning'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { requireSignedInUser } from '@/lib/auth/session'
import { getCourseCatalog, getStudentProfile } from '@/lib/data'

export const dynamic = 'force-dynamic'

export default async function CoursesPage() {
  const user = await requireSignedInUser()
  const profile = await getStudentProfile(user.id)
  if (!profile) redirect('/onboarding')
  const courses = await getCourseCatalog(user.id)
  const uniqueCourses = [...new Map(courses.map((item) => [item.courseId, item])).values()]
  return <DashboardLayout user={user} studentCode={profile.studentCode}>
    <main className="content">
      <div className="page-heading"><div><div className="eyebrow">Your learning path</div><h1 className="page-title">Courses</h1><p className="page-subtitle">Courses and classes aligned with your {profile.academicGroup} group.</p></div></div>
      <div className="course-banner"><Image src="/study-session.png" alt="A student preparing notes at a desk" width={900} height={600} /><div><span className="eyebrow">Study with intention</span><h2>Build understanding, one lesson at a time.</h2><p>Join a class to access its lessons, updates, and assigned exams.</p></div></div>
      {uniqueCourses.length ? <div className="catalog-grid">{uniqueCourses.map((course) => {
        const batchesForCourse = courses.filter((item) => item.courseId === course.courseId)
        const isEnrolled = batchesForCourse.some((item) => item.isEnrolled)
        const batch = batchesForCourse.find((item) => !item.isEnrolled) ?? batchesForCourse[0]
        return <article className="catalog-card" key={course.courseId}>
          <div className="catalog-symbol"><GraduationCap aria-hidden="true" size={20} /></div>
          <span className="pill">{course.subjectName}</span>
          <h2>{course.title}</h2>
          <p>{course.description || `A focused ${course.subjectName} course for your HSC group.`}</p>
          <div className="catalog-footer"><span className="course-meta">{batch.batchName}</span>{isEnrolled ? <Link className="button button-small" href={`/courses/${course.courseId}`}>Open course <ArrowRight aria-hidden="true" size={14} /></Link> : <form action={enrollInCourse}><input name="batchId" type="hidden" value={batch.batchId} /><button className="button button-small" type="submit"><BookOpen aria-hidden="true" size={14} /> Join class</button></form>}</div>
          {isEnrolled && <span className="enrolled-note"><CheckCircle2 aria-hidden="true" size={13} /> You’re enrolled</span>}
        </article>
      })}</div> : <div className="empty-state catalog-empty"><BookOpen aria-hidden="true" size={24} /><strong>No courses for this group just yet</strong><span>New classes will appear here as they are published by your teachers.</span><Link className="panel-link" href="/">Back to overview</Link></div>}
    </main>
  </DashboardLayout>
}
