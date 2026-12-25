import 'server-only'
import { and, count, desc, eq, gt, inArray, isNotNull, isNull, or } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  announcements,
  attendance,
  batches,
  courses,
  classSessions,
  enrollments,
  examAttempts,
  examBatches,
  exams,
  lessonProgress,
  lessons,
  studentProfiles,
  subjects,
} from '@/lib/db/schema'

export async function getStudentProfile(userId: string) {
  const [profile] = await db.select().from(studentProfiles).where(eq(studentProfiles.userId, userId)).limit(1)
  return profile ?? null
}

export async function getDashboardData(userId: string) {
  const profile = await getStudentProfile(userId)
  if (!profile) return null

  const activeEnrollments = await db.select({ batchId: enrollments.batchId })
    .from(enrollments)
    .where(and(eq(enrollments.studentId, userId), eq(enrollments.status, 'active')))
  const batchIds = activeEnrollments.map((row) => row.batchId)

  const [courseRows, examRows, attemptCountRows, attendanceCountRows, announcementRows] = await Promise.all([
    batchIds.length
      ? db.select({
        courseId: courses.id,
        title: courses.title,
        subjectName: subjects.name,
        batchName: batches.name,
      }).from(enrollments)
        .innerJoin(batches, eq(enrollments.batchId, batches.id))
        .innerJoin(courses, eq(batches.courseId, courses.id))
        .innerJoin(subjects, eq(courses.subjectId, subjects.id))
        .where(and(eq(enrollments.studentId, userId), eq(enrollments.status, 'active'), eq(courses.status, 'published')))
        .orderBy(desc(enrollments.enrolledAt))
      : Promise.resolve([]),
    batchIds.length
      ? db.select({
          id: exams.id,
          title: exams.title,
          durationMinutes: exams.durationMinutes,
          startsAt: exams.startsAt,
          endsAt: exams.endsAt,
          examType: exams.examType,
        }).from(examBatches)
          .innerJoin(exams, eq(examBatches.examId, exams.id))
          .where(and(inArray(examBatches.batchId, batchIds), eq(exams.status, 'published'), or(isNull(exams.startsAt), gt(exams.startsAt, new Date(Date.now() - 86_400_000)))))
          .orderBy(exams.startsAt)
          .limit(4)
      : Promise.resolve([]),
    db.select({ value: count() }).from(examAttempts)
      .where(and(eq(examAttempts.studentId, userId), eq(examAttempts.status, 'submitted'))),
    db.select({ value: count() }).from(attendance)
      .where(and(eq(attendance.studentId, userId), eq(attendance.status, 'present'))),
    db.select({ id: announcements.id, title: announcements.title, body: announcements.body, publishedAt: announcements.publishedAt })
      .from(announcements)
      .where(and(isNotNull(announcements.publishedAt), batchIds.length ? or(isNull(announcements.batchId), inArray(announcements.batchId, batchIds)) : isNull(announcements.batchId)))
      .orderBy(desc(announcements.publishedAt))
      .limit(3),
  ])
  const [attemptCount] = attemptCountRows
  const [attendanceCountRow] = attendanceCountRows

  let publishedLessons: { id: string; courseId: string }[] = []
  let completedLessonRows: { lessonId: string }[] = []
  const courseIds = [...new Set(courseRows.map((course) => course.courseId))]
  if (courseIds.length) {
    publishedLessons = await db.select({ id: lessons.id, courseId: lessons.courseId })
        .from(lessons)
        .where(and(inArray(lessons.courseId, courseIds), eq(lessons.status, 'published')))
    if (publishedLessons.length) {
      completedLessonRows = await db.select({ lessonId: lessonProgress.lessonId })
        .from(lessonProgress)
        .where(and(eq(lessonProgress.studentId, userId), inArray(lessonProgress.lessonId, publishedLessons.map((lesson) => lesson.id))))
    }
  }
  const completedLessonIds = new Set(completedLessonRows.map((item) => item.lessonId))
  const lessonsByCourse = new Map<string, { id: string; courseId: string }[]>()
  for (const lesson of publishedLessons) {
    const courseLessons = lessonsByCourse.get(lesson.courseId) ?? []
    courseLessons.push(lesson)
    lessonsByCourse.set(lesson.courseId, courseLessons)
  }
  const courseProgress = courseRows.map((course) => {
    const courseLessons = lessonsByCourse.get(course.courseId) ?? []
    const complete = courseLessons.filter((lesson) => completedLessonIds.has(lesson.id)).length
    return { ...course, lessonCount: courseLessons.length, complete, percent: courseLessons.length ? Math.round((complete / courseLessons.length) * 100) : 0 }
  })

  return {
    profile,
    courses: courseProgress,
    exams: examRows,
    completedLessons: completedLessonRows.length,
    totalLessons: publishedLessons.length,
    submittedExams: attemptCount?.value ?? 0,
    attendedSessions: attendanceCountRow?.value ?? 0,
    announcements: announcementRows,
  }
}

export async function getCourseCatalog(userId: string) {
  const profile = await getStudentProfile(userId)
  if (!profile) return []
  const rows = await db.select({
    courseId: courses.id,
    title: courses.title,
    description: courses.description,
    subjectName: subjects.name,
    subjectGroup: subjects.academicGroup,
    academicClass: courses.academicClass,
    topicName: courses.topicName,
    batchId: batches.id,
    batchName: batches.name,
    teacherId: batches.teacherId,
  }).from(courses)
    .innerJoin(subjects, eq(courses.subjectId, subjects.id))
    .innerJoin(batches, eq(batches.courseId, courses.id))
    .where(and(eq(courses.status, 'published'), eq(batches.status, 'active')))
    .orderBy(subjects.name, courses.title)
  const enrolledRows = await db.select({ batchId: enrollments.batchId })
    .from(enrollments)
    .where(and(eq(enrollments.studentId, userId), eq(enrollments.status, 'active')))
  const enrolledIds = new Set(enrolledRows.map((row) => row.batchId))
  return rows.filter((row) => row.subjectGroup === profile.academicGroup || row.subjectGroup === 'all')
    .map((row) => ({ ...row, isEnrolled: enrolledIds.has(row.batchId) }))
}

export async function getStudentAttendance(userId: string) {
  const rows = await db.select({
    id: attendance.id,
    status: attendance.status,
    recordedAt: attendance.recordedAt,
    title: classSessions.title,
    startsAt: classSessions.startsAt,
  }).from(attendance)
    .innerJoin(classSessions, eq(attendance.sessionId, classSessions.id))
    .where(eq(attendance.studentId, userId))
    .orderBy(desc(classSessions.startsAt))
    .limit(40)
  return rows
}
