import 'server-only'
import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, or, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  announcements,
  authUsers,
  attemptQuestions,
  batches,
  chapters,
  courses,
  enrollments,
  examAttempts,
  examBatches,
  examQuestions,
  exams,
  lessonProgress,
  lessons,
  questionAnswers,
  questionOptions,
  questions,
  studentAnswerSelections,
  siteActivityDaily,
  studentProfiles,
  subjects,
} from '@/lib/db/schema'

export async function getSiteActivityForStudent(userId: string) {
  const today = new Date()
  const startDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - 364))
    .toISOString()
    .slice(0, 10)

  return db.select({
    activityDate: siteActivityDaily.activityDate,
    activeSeconds: siteActivityDaily.activeSeconds,
  }).from(siteActivityDaily)
    .where(and(eq(siteActivityDaily.userId, userId), gte(siteActivityDaily.activityDate, startDate)))
    .orderBy(siteActivityDaily.activityDate)
}

export async function getCourseDetailsForStudent(userId: string, courseId: string) {
  const [course] = await db.select({
    id: courses.id,
    title: courses.title,
    description: courses.description,
    subjectName: subjects.name,
    academicClass: courses.academicClass,
    topicName: courses.topicName,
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

export async function getPracticeSubjectsForStudent(academicGroup: string) {
  const [subjectRows, eligibleQuestions] = await Promise.all([
    db.select({ id: subjects.id, name: subjects.name }).from(subjects)
      .where(or(eq(subjects.academicGroup, academicGroup), eq(subjects.academicGroup, 'all')))
      .orderBy(subjects.name),
    db.select({ subjectId: chapters.subjectId, questionId: questions.id })
      .from(questions)
      .innerJoin(chapters, eq(questions.chapterId, chapters.id))
      .innerJoin(questionOptions, eq(questionOptions.questionId, questions.id))
      .innerJoin(questionAnswers, eq(questionAnswers.questionId, questions.id))
      .where(and(
        eq(questions.status, 'published'),
        inArray(questions.questionType, ['single_choice', 'multiple_choice']),
      ))
      .groupBy(chapters.subjectId, questions.id)
      .having(sql`count(distinct ${questionOptions.id}) >= 2 AND count(distinct ${questionAnswers.optionId}) > 0`),
  ])
  const counts = new Map<string, number>()
  for (const question of eligibleQuestions) counts.set(question.subjectId, (counts.get(question.subjectId) ?? 0) + 1)
  return subjectRows
    .map((subject) => ({ ...subject, questionCount: counts.get(subject.id) ?? 0 }))
    .filter((subject) => subject.questionCount > 0)
}

export async function getPracticeCatalogForStudent(academicGroup: string) {
  const eligibleQuestions = await db.select({
    subjectId: chapters.subjectId,
    subjectName: subjects.name,
    academicClass: questions.academicClass,
    topicName: questions.topicName,
  })
    .from(questions)
    .innerJoin(chapters, eq(questions.chapterId, chapters.id))
    .innerJoin(subjects, eq(chapters.subjectId, subjects.id))
    .innerJoin(questionOptions, eq(questionOptions.questionId, questions.id))
    .innerJoin(questionAnswers, eq(questionAnswers.questionId, questions.id))
    .where(and(
      or(eq(subjects.academicGroup, academicGroup), eq(subjects.academicGroup, 'all')),
      eq(questions.status, 'published'),
      inArray(questions.questionType, ['single_choice', 'multiple_choice']),
    ))
    .groupBy(chapters.subjectId, subjects.name, questions.id, questions.academicClass, questions.topicName)
    .having(sql`count(distinct ${questionOptions.id}) >= 2 AND count(distinct ${questionAnswers.optionId}) > 0`)

  const keys = new Set<string>()
  return eligibleQuestions.filter((item) => {
    const key = `${item.subjectId}:${item.academicClass}:${item.topicName}`
    if (keys.has(key)) return false
    keys.add(key)
    return true
  }).map((item) => ({
    subjectId: item.subjectId,
    subjectName: item.subjectName,
    academicClass: item.academicClass,
    topicName: item.topicName,
  }))
}

export async function getPracticeHistoryForStudent(userId: string) {
  return db.select({
    attemptId: examAttempts.id,
    title: exams.title,
    status: examAttempts.status,
    startedAt: examAttempts.startedAt,
    totalMarks: examAttempts.totalMarks,
    correctCount: examAttempts.correctCount,
  }).from(examAttempts)
    .innerJoin(exams, eq(examAttempts.examId, exams.id))
    .where(and(
      eq(examAttempts.studentId, userId),
      eq(exams.createdBy, userId),
      eq(exams.examType, 'practice'),
    ))
    .orderBy(desc(examAttempts.startedAt))
    .limit(30)
}

export async function getRecentExamResultsForStudent(userId: string) {
  const results = await db.select({
    attemptId: examAttempts.id,
    examId: examAttempts.examId,
    title: exams.title,
    startedAt: examAttempts.startedAt,
    submittedAt: examAttempts.submittedAt,
    totalMarks: examAttempts.totalMarks,
    correctCount: examAttempts.correctCount,
    incorrectCount: examAttempts.incorrectCount,
    unansweredCount: examAttempts.unansweredCount,
  }).from(examAttempts)
    .innerJoin(exams, eq(examAttempts.examId, exams.id))
    .where(and(
      eq(examAttempts.studentId, userId),
      eq(examAttempts.status, 'submitted'),
    ))
    .orderBy(sql`${examAttempts.submittedAt} DESC NULLS LAST`, desc(examAttempts.startedAt))
    .limit(5)
  if (!results.length) return []

  const examTotals = await db.select({
    examId: examQuestions.examId,
    maxMarks: sql<number>`coalesce(sum(${examQuestions.marks}), 0)::float8`,
  }).from(examQuestions)
    .where(inArray(examQuestions.examId, [...new Set(results.map((result) => result.examId))]))
    .groupBy(examQuestions.examId)
  const maxMarksByExam = new Map(examTotals.map((exam) => [exam.examId, exam.maxMarks]))

  return results.map(({ examId, ...result }) => ({
    ...result,
    maxMarks: maxMarksByExam.get(examId) ?? 0,
  }))
}

export async function getStudentLeaderboard() {
  const attemptScores = db.select({
    studentId: examAttempts.studentId,
    percentage: sql<number>`LEAST(100::numeric, GREATEST(0::numeric, ${examAttempts.totalMarks} / NULLIF(SUM(${examQuestions.marks}), 0) * 100))::float8`.as('percentage'),
  }).from(examAttempts)
    .innerJoin(examQuestions, eq(examQuestions.examId, examAttempts.examId))
    .where(and(
      eq(examAttempts.status, 'submitted'),
      isNotNull(examAttempts.totalMarks),
    ))
    .groupBy(examAttempts.id, examAttempts.studentId, examAttempts.totalMarks)
    .having(sql`SUM(${examQuestions.marks}) > 0`)
    .as('attempt_scores')

  return db.select({
    userId: studentProfiles.userId,
    name: authUsers.name,
    averagePercentage: sql<number>`AVG(${attemptScores.percentage})::float8`,
    examCount: sql<number>`COUNT(*)::int`,
  }).from(attemptScores)
    .innerJoin(studentProfiles, eq(studentProfiles.userId, attemptScores.studentId))
    .innerJoin(authUsers, eq(authUsers.id, studentProfiles.userId))
    .groupBy(studentProfiles.userId, authUsers.name)
    .orderBy(desc(sql`AVG(${attemptScores.percentage})`), asc(authUsers.name))
}

export async function getStudentPublicProfile(userId: string) {
  const [student] = await db.select({
    name: authUsers.name,
    college: studentProfiles.college,
    hscYear: studentProfiles.hscYear,
    academicGroup: studentProfiles.academicGroup,
  })
    .from(studentProfiles)
    .innerJoin(authUsers, eq(authUsers.id, studentProfiles.userId))
    .where(eq(studentProfiles.userId, userId))
    .limit(1)
  return student ?? null
}

export async function getExamDetailsForStudent(userId: string, examId: string) {
  const [practiceExam] = await db.select({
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
  }).from(exams)
    .where(and(
      eq(exams.id, examId),
      eq(exams.createdBy, userId),
      eq(exams.examType, 'practice'),
      eq(exams.status, 'published'),
    ))
    .limit(1)
  if (practiceExam) {
    const [questionRows, ownAttempts] = await Promise.all([
      db.select({ questionId: examQuestions.questionId }).from(examQuestions).where(eq(examQuestions.examId, examId)),
      db.select({ id: examAttempts.id, status: examAttempts.status, attemptNumber: examAttempts.attemptNumber, totalMarks: examAttempts.totalMarks })
        .from(examAttempts).where(and(eq(examAttempts.studentId, userId), eq(examAttempts.examId, examId)))
        .orderBy(desc(examAttempts.startedAt)),
    ])
    return { ...practiceExam, batchName: 'Personal practice', batchId: '', questionCount: questionRows.length, attempts: ownAttempts, latestAttemptId: ownAttempts[0]?.id ?? null }
  }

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
    .orderBy(desc(examAttempts.startedAt))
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
  if (result.status !== 'submitted' || result.feedbackPolicy !== 'after_submit') return { ...result, questions: [] }

  const items = await db.select().from(attemptQuestions)
    .where(eq(attemptQuestions.attemptId, attemptId))
    .orderBy(attemptQuestions.position)
  const selectedRows = items.length
    ? await db.select().from(studentAnswerSelections)
      .where(inArray(studentAnswerSelections.attemptQuestionId, items.map((item) => item.id)))
    : []
  const answerNoteRows = items.length
    ? await db.select({
      questionId: questionAnswers.questionId,
      optionId: questionAnswers.optionId,
      answerNote: questionAnswers.answerNote,
    }).from(questionAnswers)
      .where(inArray(questionAnswers.questionId, items.map((item) => item.questionId)))
    : []
  const selectedByQuestion = new Map<string, string[]>()
  for (const selection of selectedRows) {
    const selected = selectedByQuestion.get(selection.attemptQuestionId) ?? []
    selected.push(selection.optionId)
    selectedByQuestion.set(selection.attemptQuestionId, selected)
  }
  return {
    ...result,
    questions: items.map((item) => {
      const snapshot = item.questionSnapshot as { answerNotes?: string[]; [key: string]: unknown }
      const fallbackNotes = answerNoteRows.flatMap((answer) => {
        const note = answer.answerNote?.trim()
        return answer.questionId === item.questionId && item.correctOptionIds.includes(answer.optionId) && note ? [note] : []
      })
      const answerNotes = snapshot.answerNotes ?? [...new Set(fallbackNotes)]
      return {
        id: item.id,
        position: item.position,
        marks: item.marks,
        questionSnapshot: { ...snapshot, answerNotes },
        optionsSnapshot: item.optionsSnapshot,
        correctOptionIds: item.correctOptionIds,
        selectedOptionIds: selectedByQuestion.get(item.id) ?? [],
      }
    }),
  }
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
