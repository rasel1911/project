import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, GraduationCap, Layers3, Sparkles } from 'lucide-react'
import { enrollInCourse } from '@/app/actions/learning'
import { requireSignedInUser } from '@/lib/auth/session'
import { getCourseCatalog, getStudentProfile } from '@/lib/data'

export const dynamic = 'force-dynamic'

type SearchParams = Promise<{ class?: string | string[]; subject?: string | string[]; topic?: string | string[] }>

const courseClasses = [
  { value: 'ssc', label: 'SSC', description: 'Build strong foundations through guided lessons.' },
  { value: 'hsc', label: 'HSC', description: 'Explore HSC subjects, chapters and focused topics.' },
  { value: 'admission', label: 'Admission', description: 'Prepare for competitive university entrance courses.' },
] as const

export default async function CoursesPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireSignedInUser()
  const profile = await getStudentProfile(user.id)
  if (!profile) redirect('/onboarding')
  const courses = await getCourseCatalog(user.id)
  const filters = await searchParams
  const selectedClass = typeof filters.class === 'string' ? filters.class : null
  const selectedSubject = typeof filters.subject === 'string' ? filters.subject : null
  const selectedTopic = typeof filters.topic === 'string' ? filters.topic : null
  if (selectedClass && !courseClasses.some((item) => item.value === selectedClass)) notFound()

  const catalog = [...new Map(courses.map((item) => [item.courseId, item])).values()].map((course) => {
    const batchesForCourse = courses.filter((item) => item.courseId === course.courseId)
    return {
      ...course,
      topicName: course.topicName ?? batchesForCourse[0]?.batchName ?? 'General',
      isEnrolled: batchesForCourse.some((item) => item.isEnrolled),
      batch: batchesForCourse.find((item) => !item.isEnrolled) ?? batchesForCourse[0],
    }
  })

  const classCourses = selectedClass
    ? catalog.filter((course) => course.academicClass === selectedClass)
    : catalog
  const subjects = [...new Set(classCourses.map((course) => course.subjectName))]
  if (selectedSubject && !subjects.includes(selectedSubject)) notFound()

  const subjectCourses = selectedSubject
    ? classCourses.filter((course) => course.subjectName === selectedSubject)
    : classCourses
  if (selectedTopic && !subjectCourses.some((course) => course.topicName === selectedTopic)) notFound()
  const visibleCourses = selectedTopic
    ? subjectCourses.filter((course) => course.topicName === selectedTopic)
    : subjectCourses

  const countByClass = new Map(courseClasses.map((studyClass) => [
    studyClass.value,
    catalog.filter((course) => course.academicClass === studyClass.value).length,
  ]))
  const totalCourses = catalog.length
  const activeClass = courseClasses.find((item) => item.value === selectedClass)

  return (
    <main className="content mcq-page course-library">
      <section className="mcq-hero course-hero">
        <div className="mcq-hero-copy">
          <span className="mcq-kicker"><Sparkles aria-hidden="true" size={14} /> Your learning library</span>
          <h1>{activeClass ? `${activeClass.label} courses` : 'Explore courses'}</h1>
          <p>Choose a class, subject and topic to find structured lessons for your {profile.academicGroup} study path.</p>
        </div>
        <div className="mcq-hero-stat" aria-label={`${totalCourses} published courses`}>
          <span className="mcq-hero-stat-icon"><Layers3 aria-hidden="true" size={19} /></span>
          <strong>{totalCourses.toLocaleString()}</strong>
          <span>published courses</span>
        </div>
      </section>

      {!selectedClass ? (
        <>
          <div className="mcq-section-heading">
            <div><span className="eyebrow">Choose your level</span><h2>Where are you studying?</h2></div>
            <span className="mcq-step">01 <span>/ 03</span></span>
          </div>
          <section className="mcq-class-grid" aria-label="Choose a class">
            {courseClasses.map((studyClass, index) => (
              <Link className={`mcq-class-card course-class-card-${studyClass.value}`} href={`/courses?class=${studyClass.value}`} key={studyClass.value}>
                <span className="mcq-card-number">0{index + 1}</span>
                <span className="mcq-class-icon"><GraduationCap aria-hidden="true" size={22} /></span>
                <span className="mcq-class-label">{studyClass.label}</span>
                <span className="mcq-class-description">{studyClass.description}</span>
                <span className="mcq-card-footer">
                  <span>{countByClass.get(studyClass.value)?.toLocaleString() ?? '0'} courses</span>
                  <span className="mcq-arrow"><ArrowRight aria-hidden="true" size={17} /></span>
                </span>
              </Link>
            ))}
          </section>
        </>
      ) : (
        <>
          <Link className="back-link" href="/courses"><ArrowLeft aria-hidden="true" size={15} /> All classes</Link>
          <section className="mcq-class-banner">
            <div className="mcq-class-banner-icon"><GraduationCap aria-hidden="true" size={24} /></div>
            <div>
              <span className="eyebrow">{activeClass?.label} course library</span>
              <h1>{selectedTopic ?? (selectedSubject ? selectedSubject : `Explore ${activeClass?.label} subjects`)}</h1>
              <p>{selectedTopic ? `${selectedSubject} · ${activeClass?.label} · ${visibleCourses.length} course${visibleCourses.length === 1 ? '' : 's'}` : 'Browse subjects and topics to open a course.'}</p>
            </div>
            <span className="mcq-step">02 <span>/ 03</span></span>
          </section>

          {!selectedSubject && !selectedTopic ? (
            <section className="course-catalog" aria-label="Subjects and topics">
              {subjects.length ? subjects.map((subjectName) => {
                const subjectTopics = [...new Set(classCourses.filter((course) => course.subjectName === subjectName).map((course) => course.topicName))]
                return (
                  <section className="mcq-subject-group" key={subjectName}>
                    <div className="mcq-subject-heading">
                      <Link className="mcq-subject-link" href={`/courses?class=${selectedClass}&subject=${encodeURIComponent(subjectName)}`}>
                        <h3>{subjectName}</h3><ArrowRight aria-hidden="true" size={15} />
                      </Link>
                      <span>{subjectTopics.length} topic{subjectTopics.length === 1 ? '' : 's'}</span>
                    </div>
                    <div className="mcq-topic-grid">
                      {subjectTopics.map((topicName) => {
                        const topicCount = classCourses.filter((course) => course.subjectName === subjectName && course.topicName === topicName).length
                        return (
                          <Link className="mcq-topic-card" href={`/courses?class=${selectedClass}&subject=${encodeURIComponent(subjectName)}&topic=${encodeURIComponent(topicName)}`} key={topicName}>
                            <span className="mcq-topic-icon"><BookOpen aria-hidden="true" size={17} /></span>
                            <span className="mcq-topic-copy"><strong>{topicName}</strong><small>{topicCount} course{topicCount === 1 ? '' : 's'}</small></span>
                            <ArrowRight aria-hidden="true" className="mcq-topic-arrow" size={17} />
                          </Link>
                        )
                      })}
                    </div>
                  </section>
                )
              }) : <div className="empty-state catalog-empty"><BookOpen aria-hidden="true" size={24} /><strong>No {activeClass?.label} courses yet</strong><span>Published courses will appear here when they are added.</span></div>}
            </section>
          ) : selectedSubject && !selectedTopic ? (
            <section className="course-catalog" aria-label="Topics">
              <div className="mcq-selection-heading">
                <div><span className="eyebrow">Browse topics</span><h2>{selectedSubject}</h2></div>
                <span className="mcq-step">03 <span>/ 03</span></span>
              </div>
              <div className="mcq-topic-grid">
                {[...new Set(subjectCourses.map((course) => course.topicName))].map((topicName) => {
                  const topicCount = subjectCourses.filter((course) => course.topicName === topicName).length
                  return (
                    <Link className="mcq-topic-card" href={`/courses?class=${selectedClass}&subject=${encodeURIComponent(selectedSubject)}&topic=${encodeURIComponent(topicName)}`} key={topicName}>
                      <span className="mcq-topic-icon"><BookOpen aria-hidden="true" size={17} /></span>
                      <span className="mcq-topic-copy"><strong>{topicName}</strong><small>{topicCount} course{topicCount === 1 ? '' : 's'}</small></span>
                      <ArrowRight aria-hidden="true" className="mcq-topic-arrow" size={17} />
                    </Link>
                  )
                })}
              </div>
              <Link className="mcq-back-subjects" href={`/courses?class=${selectedClass}`}><ArrowLeft aria-hidden="true" size={14} /> All subjects</Link>
            </section>
          ) : (
            <section className="course-topic-catalog" aria-label="Courses">
              <nav className="mcq-breadcrumb" aria-label="Breadcrumb">
                <Link href="/courses">Courses</Link><span aria-hidden="true">›</span>
                <Link href={`/courses?class=${selectedClass}`}>{activeClass?.label}</Link><span aria-hidden="true">›</span>
                <Link href={`/courses?class=${selectedClass}&subject=${encodeURIComponent(selectedSubject ?? '')}`}>{selectedSubject}</Link>
                {selectedTopic && <><span aria-hidden="true">›</span><span>{selectedTopic}</span></>}
              </nav>
              {visibleCourses.length ? (
                <div className="catalog-grid course-catalog-grid">
                  {visibleCourses.map((course) => (
                    <article className="catalog-card" key={course.courseId}>
                      <div className="catalog-symbol"><GraduationCap aria-hidden="true" size={20} /></div>
                      <span className="pill">{course.subjectName}</span>
                      <h2>{course.title}</h2>
                      <p>{course.description || `A focused ${course.subjectName} course for ${course.academicClass?.toUpperCase() ?? 'students'}.`}</p>
                      <div className="catalog-footer">
                        <span className="course-meta">{course.academicClass?.toUpperCase()} · {course.topicName}</span>
                        {course.isEnrolled ? <Link className="button button-small" href={`/courses/${course.courseId}`}>Open course <ArrowRight aria-hidden="true" size={14} /></Link> : course.batch ? <form action={enrollInCourse}><input name="batchId" type="hidden" value={course.batch.batchId} /><button className="button button-small" type="submit"><BookOpen aria-hidden="true" size={14} /> Join class</button></form> : null}
                      </div>
                      {course.isEnrolled && <span className="enrolled-note"><CheckCircle2 aria-hidden="true" size={13} /> You’re enrolled</span>}
                    </article>
                  ))}
                </div>
              ) : <div className="empty-state catalog-empty"><BookOpen aria-hidden="true" size={24} /><strong>No courses found</strong><span>Try another topic or browse all subjects.</span></div>}
              <Link className="mcq-back-subjects" href={`/courses?class=${selectedClass}${selectedSubject ? `&subject=${encodeURIComponent(selectedSubject)}` : ''}`}><ArrowLeft aria-hidden="true" size={14} /> Back to topics</Link>
            </section>
          )}
        </>
      )}
    </main>
  )
}
