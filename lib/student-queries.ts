import 'server-only'
import { and, desc, eq, inArray, isNotNull, isNull, or } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  announcements,
  attemptQuestions,
  batches,
  courses,
  enrollments,
  examAttempts,
  examBatches,
  examQuestions,
  exams,
  lessonProgress,
  lessons,
  studentProfiles,
  subjects,
} from '@/lib/db/schema'

export async function getCourseDetailsForStudent(userId: string, courseId: string) {
  const [course] = await db.select({
    id: courses.id,
    title: courses.title,
    description: courses.description,
    subjectName: subjects.name,
  }).from(enrollments)
    .innerJoin(batches, eq(enrollments.batchId, batches.id))
    .innerJoin(courses, eq(batches.courseId, courses.id))
    .innerJoin(subjects, eq(courses.subjectId, subjects.id))
    .where(and(eq(enrollments.studentId, userId), eq(enrollments.status, 'active'), eq(courses.id, courseId)))
    .limit(1)
  if (!course) return null
  const courseLessons = await db.select({ id: lessons.id, title: lessons.title, summary: lessons.summary, content: lessons.content, videoUrl: lessons.videoUrl, position: lessons.position })
    .from(lessons)
    .where(and(eq(lessons.courseId, courseId), eq(lessons.status, 'published')))
    .orderBy(lessons.position, lessons.title)
  const completed = courseLessons.length
    ? await db.select({ lessonId: lessonProgress.lessonId }).from(lessonProgress)
        .where(and(eq(lessonProgress.studentId, userId), inArray(lessonProgress.lessonId, courseLessons.map((lesson) => lesson.id))))
    : []
  const completedIds = new Set(completed.map((item) => item.lessonId))
  return { ...course, lessons: courseLessons.map((lesson) => ({ ...lesson, completed: completedIds.has(lesson.id) })) }
}

export async function getExamCatalogForStudent(userId: string) {
  const enrollmentRows = await db.select({ batchId: enrollments.batchId }).from(enrollments)
    .where(and(eq(enrollments.studentId, userId), eq(enrollments.status, 'active')))
  const batchIds = enrollmentRows.map((row) => row.batchId)
  if (!batchIds.length) return []
  const assigned = await db.select({
    id: exams.id,
    title: exams.title,
    description: exams.description,
    durationMinutes: exams.durationMinutes,
    startsAt: exams.startsAt,
    endsAt: exams.endsAt,
    examType: exams.examType,
    maxAttempts: exams.maxAttempts,
    allowResume: exams.allowResume,
    batchId: examBatches.batchId,
    batchName: batches.name,
  }).from(examBatches)
    .innerJoin(exams, eq(examBatches.examId, exams.id))
    .innerJoin(batches, eq(examBatches.batchId, batches.id))
    .where(and(inArray(examBatches.batchId, batchIds), eq(exams.status, 'published')))
    .orderBy(exams.startsAt, exams.title)
  const examIds = [...new Set(assigned.map((exam) => exam.id))]
  const attemptRows = examIds.length
    ? await db.select({ id: examAttempts.id, examId: examAttempts.examId, status: examAttempts.status, attemptNumber: examAttempts.attemptNumber, totalMarks: examAttempts.totalMarks })
        .from(examAttempts)
        .where(and(eq(examAttempts.studentId, userId), inArray(examAttempts.examId, examIds)))
        .orderBy(desc(examAttempts.startedAt))
    : []
  return assigned.map((exam) => {
    const attempts = attemptRows.filter((attempt) => attempt.examId === exam.id)
    return { ...exam, attempts, submittedAttempts: attempts.filter((attempt) => attempt.status === 'submitted').length, activeAttempt: attempts.find((attempt) => attempt.status === 'in_progress') ?? null }
  })
}

export async function getExamDetailsForStudent(userId: string, examId: string) {
  const enrollmentRows = await db.select({ batchId: enrollments.batchId }).from(enrollments)
    .where(and(eq(enrollments.studentId, userId), eq(enrollments.status, 'active')))
  const batchIds = enrollmentRows.map((row) => row.batchId)
  if (!batchIds.length) return null
  const [exam] = await db.select({
    id: exams.id,
    title: exams.title,
    description: exams.description,
    durationMinutes: exams.durationMinutes,
    startsAt: exams.startsAt,
    endsAt: exams.endsAt,
    examType: exams.examType,
    maxAttempts: exams.maxAttempts,
    allowResume: exams.allowResume,
    feedbackReleasePolicy: exams.feedbackReleasePolicy,
    batchName: batches.name,
    batchId: examBatches.batchId,
  }).from(examBatches)
    .innerJoin(exams, eq(examBatches.examId, exams.id))
    .innerJoin(batches, eq(examBatches.batchId, batches.id))
    .where(and(eq(exams.id, examId), inArray(examBatches.batchId, batchIds), eq(exams.status, 'published')))
    .limit(1)
  if (!exam) return null
  const questionRows = await db.select({ questionId: examQuestions.questionId }).from(examQuestions).where(eq(examQuestions.examId, examId))
  const [attempts] = await db.select({ all: examAttempts.id }).from(examAttempts)
    .where(and(eq(examAttempts.studentId, userId), eq(examAttempts.examId, examId)))
    .orderBy(desc(examAttempts.startedAt))
    .limit(1)
  const ownAttempts = await db.select({ id: examAttempts.id, status: examAttempts.status, attemptNumber: examAttempts.attemptNumber, totalMarks: examAttempts.totalMarks })
    .from(examAttempts).where(and(eq(examAttempts.studentId, userId), eq(examAttempts.examId, examId)))
  return { ...exam, questionCount: questionRows.length, attempts: ownAttempts, latestAttemptId: attempts?.all ?? null }
}

export async function getOwnedAttemptForStudent(userId: string, attemptId: string) {
  const [attempt] = await db.select({
    id: examAttempts.id,
    status: examAttempts.status,
    startedAt: examAttempts.startedAt,
    expiresAt: examAttempts.expiresAt,
    examId: exams.id,
    examTitle: exams.title,
    durationMinutes: exams.durationMinutes,
  }).from(examAttempts)
    .innerJoin(exams, eq(examAttempts.examId, exams.id))
    .where(and(eq(examAttempts.id, attemptId), eq(examAttempts.studentId, userId)))
    .limit(1)
  if (!attempt) return null
  const questions = await db.select().from(attemptQuestions)
    .where(eq(attemptQuestions.attemptId, attemptId))
    .orderBy(attemptQuestions.position)
  return { ...attempt, questions }
}

export async function getExamResultForStudent(userId: string, attemptId: string) {
  const [result] = await db.select({
    id: examAttempts.id,
    status: examAttempts.status,
    startedAt: examAttempts.startedAt,
    submittedAt: examAttempts.submittedAt,
    expiresAt: examAttempts.expiresAt,
    totalMarks: examAttempts.totalMarks,
    correctCount: examAttempts.correctCount,
    incorrectCount: examAttempts.incorrectCount,
    unansweredCount: examAttempts.unansweredCount,
    examTitle: exams.title,
    feedbackPolicy: exams.feedbackReleasePolicy,
  }).from(examAttempts)
    .innerJoin(exams, eq(examAttempts.examId, exams.id))
    .where(and(eq(examAttempts.id, attemptId), eq(examAttempts.studentId, userId)))
    .limit(1)
  if (!result || !['submitted', 'expired'].includes(result.status)) return null
  return result
}

export async function getAnnouncementsForStudent(userId: string) {
  const profile = await db.select({ userId: studentProfiles.userId }).from(studentProfiles).where(eq(studentProfiles.userId, userId)).limit(1)
  if (!profile.length) return []
  const rows = await db.select({ batchId: enrollments.batchId }).from(enrollments)
    .where(and(eq(enrollments.studentId, userId), eq(enrollments.status, 'active')))
  const batchIds = rows.map((row) => row.batchId)
  return db.select({ id: announcements.id, title: announcements.title, body: announcements.body, publishedAt: announcements.publishedAt })
    .from(announcements)
    .where(and(isNotNull(announcements.publishedAt), batchIds.length ? or(isNull(announcements.batchId), inArray(announcements.batchId, batchIds)) : isNull(announcements.batchId)))
    .orderBy(desc(announcements.publishedAt))
    .limit(100)
}
