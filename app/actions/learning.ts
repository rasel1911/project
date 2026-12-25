'use server'

import { and, eq, inArray, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireSignedInUser } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { attemptQuestions, batches, chapters, courses, enrollments, examAttempts, examBatches, examQuestions, exams, lessonProgress, lessons, questionAnswers, questionOptions, questions, studentAnswerSelections, studentAnswerTexts, subjects } from '@/lib/db/schema'
import { getStudentProfile } from '@/lib/data'

const AUTO_SUBMIT_GRACE_MS = 30_000

export async function enrollInCourse(formData: FormData) {
  const user = await requireSignedInUser()
  const profile = await getStudentProfile(user.id)
  if (!profile) redirect('/onboarding')
  const batchId = String(formData.get('batchId') ?? '')
  if (!/^[0-9a-f-]{36}$/i.test(batchId)) throw new Error('Choose a valid class.')
  const [batch] = await db.select({ id: batches.id, courseId: batches.courseId, academicGroup: subjects.academicGroup }).from(batches)
    .innerJoin(courses, eq(batches.courseId, courses.id))
    .innerJoin(subjects, eq(courses.subjectId, subjects.id))
    .where(and(eq(batches.id, batchId), eq(batches.status, 'active'), eq(courses.status, 'published')))
    .limit(1)
  if (!batch || (batch.academicGroup !== profile.academicGroup && batch.academicGroup !== 'all')) throw new Error('This class is not available for your HSC group.')
  await db.insert(enrollments).values({ studentId: user.id, batchId: batch.id, status: 'active' }).onConflictDoNothing()
  revalidatePath('/courses')
  revalidatePath('/')
}

export async function markLessonComplete(formData: FormData) {
  const user = await requireSignedInUser()
  const lessonId = String(formData.get('lessonId') ?? '')
  if (!/^[0-9a-f-]{36}$/i.test(lessonId)) redirect('/courses')
  const [lesson] = await db.select({ id: lessons.id, courseId: lessons.courseId })
    .from(lessons)
    .innerJoin(batches, eq(lessons.courseId, batches.courseId))
    .innerJoin(enrollments, eq(batches.id, enrollments.batchId))
    .where(and(eq(lessons.id, lessonId), eq(enrollments.studentId, user.id), eq(enrollments.status, 'active')))
    .limit(1)
  if (!lesson) redirect('/courses')
  await db.insert(lessonProgress).values({ lessonId, studentId: user.id, completedAt: new Date() }).onConflictDoNothing()
  revalidatePath(`/courses/${lesson.courseId}`)
  revalidatePath('/')
}

export async function createPracticeExam(formData: FormData) {
  const user = await requireSignedInUser()
  const profile = await getStudentProfile(user.id)
  if (!profile) redirect('/onboarding')

  const subjectId = String(formData.get('subjectId') ?? '')
  const academicClass = String(formData.get('academicClass') ?? '')
  const topicName = String(formData.get('topicName') ?? '')
  const questionCount = Number(formData.get('questionCount'))
  const durationMinutes = Number(formData.get('durationMinutes'))
  const validClass = academicClass === 'all' || ['ssc', 'hsc', 'admission'].includes(academicClass)
  if (!(subjectId === 'all' || /^[0-9a-f-]{36}$/i.test(subjectId))
    || !validClass
    || (topicName !== 'all' && topicName.length < 1)
    || !Number.isInteger(questionCount) || questionCount < 1 || questionCount > 100
    || !Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 240) {
    redirect('/exams/practice?error=invalid')
  }

  let subjectName: string | null = null
  if (subjectId !== 'all') {
    const [subject] = await db.select({ name: subjects.name }).from(subjects)
      .where(and(
        eq(subjects.id, subjectId),
        inArray(subjects.academicGroup, [profile.academicGroup, 'all']),
      ))
      .limit(1)
    if (!subject) redirect('/exams/practice?error=invalid')
    subjectName = subject.name
  }

  const examId = await db.transaction(async (tx) => {
    const filters = [
      eq(questions.status, 'published'),
      inArray(questions.questionType, ['single_choice', 'multiple_choice']),
    ]
    if (academicClass !== 'all') filters.push(eq(questions.academicClass, academicClass))
    if (subjectId !== 'all') filters.push(eq(chapters.subjectId, subjectId))
    if (topicName !== 'all') filters.push(eq(questions.topicName, topicName))

    const selectedQuestions = await tx.select({ id: questions.id, marks: questions.marks })
      .from(questions)
      .innerJoin(chapters, eq(questions.chapterId, chapters.id))
      .innerJoin(questionOptions, eq(questionOptions.questionId, questions.id))
      .innerJoin(questionAnswers, eq(questionAnswers.questionId, questions.id))
      .where(and(...filters))
      .groupBy(questions.id, questions.marks)
      .having(sql`count(distinct ${questionOptions.id}) >= 2 AND count(distinct ${questionAnswers.optionId}) > 0`)
      .orderBy(sql`random()`)
      .limit(questionCount)
    if (selectedQuestions.length !== questionCount) return null

    const classLabel = academicClass === 'all' ? 'All classes' : academicClass.toUpperCase()
    const subjectLabel = subjectName ?? 'All subjects'
    const topicLabel = topicName === 'all' ? 'all topics' : topicName
    const [exam] = await tx.insert(exams).values({
      title: `${classLabel} · ${subjectLabel} · ${questionCount}-question practice`,
      description: `A randomly selected practice set covering ${topicLabel}.`,
      examType: 'practice',
      createdBy: user.id,
      durationMinutes,
      status: 'published',
      maxAttempts: 1,
      allowResume: true,
      feedbackReleasePolicy: 'after_submit',
    }).returning({ id: exams.id })
    if (!exam) return null
    await tx.insert(examQuestions).values(selectedQuestions.map((question, index) => ({
      examId: exam.id,
      questionId: question.id,
      position: index + 1,
      marks: question.marks,
    })))
    return exam.id
  })

  if (!examId) redirect('/exams/practice?error=not-enough')
  revalidatePath('/exams')
  redirect(`/exams/${examId}`)
}

export async function startExam(formData: FormData) {
  const user = await requireSignedInUser()
  const profile = await getStudentProfile(user.id)
  if (!profile) redirect('/onboarding')
  const examId = String(formData.get('examId') ?? '')
  if (!/^[0-9a-f-]{36}$/i.test(examId)) redirect('/exams')
  const [ownPracticeExam] = await db.select().from(exams)
    .where(and(
      eq(exams.id, examId),
      eq(exams.createdBy, user.id),
      eq(exams.examType, 'practice'),
      eq(exams.status, 'published'),
    ))
    .limit(1)
  let examRecord = ownPracticeExam
  if (!examRecord) {
    const batchRows = await db.select({ batchId: enrollments.batchId }).from(enrollments)
      .where(and(eq(enrollments.studentId, user.id), eq(enrollments.status, 'active')))
    const batchIds = batchRows.map((row) => row.batchId)
    if (!batchIds.length) redirect('/exams')
    const [assignedExam] = await db.select({ exams }).from(exams)
      .innerJoin(examBatches, eq(exams.id, examBatches.examId))
      .where(and(eq(exams.id, examId), eq(exams.status, 'published'), inArray(examBatches.batchId, batchIds)))
      .limit(1)
    if (!assignedExam) redirect('/exams')
    examRecord = assignedExam.exams
  }
  const now = new Date()
  if (examRecord.startsAt && examRecord.startsAt > now) redirect('/exams')
  if (examRecord.endsAt && examRecord.endsAt < now) redirect('/exams')

  let attemptId = ''
  await db.transaction(async (tx) => {
    await tx.select({ id: exams.id }).from(exams).where(eq(exams.id, examId)).for('update')
    const existing = await tx.select({ id: examAttempts.id, attemptNumber: examAttempts.attemptNumber, status: examAttempts.status })
      .from(examAttempts)
      .where(and(eq(examAttempts.examId, examId), eq(examAttempts.studentId, user.id)))
    const active = existing.find((attempt) => attempt.status === 'in_progress')
    if (active && examRecord.allowResume && active.id) {
      attemptId = active.id
      return
    }
    const submitted = existing.filter((attempt) => attempt.status === 'submitted' || attempt.status === 'expired').length
    const maxAttemptNumber = existing.reduce((maximum, attempt) => Math.max(maximum, attempt.attemptNumber), 0)
    if (submitted >= examRecord.maxAttempts) return

    const [attempt] = await tx.insert(examAttempts).values({
      examId,
      studentId: user.id,
      attemptNumber: maxAttemptNumber + 1,
      status: 'in_progress',
      expiresAt: new Date(now.getTime() + examRecord.durationMinutes * 60_000),
    }).returning({ id: examAttempts.id })
    if (!attempt) return
    const examQuestionRows = await tx.select({ questionId: examQuestions.questionId, marks: examQuestions.marks })
      .from(examQuestions)
      .where(eq(examQuestions.examId, examId))
      .orderBy(examQuestions.position)
    const questionIds = examQuestionRows.map((item) => item.questionId)
    if (!questionIds.length) {
      attemptId = attempt.id
      return
    }
    const [questionRows, optionRows, answerRows] = await Promise.all([
      tx.select({
        id: questions.id,
        text: questions.questionText,
        type: questions.questionType,
        difficulty: questions.difficulty,
        explanation: questions.explanation,
        negativeMarks: questions.negativeMarks,
      }).from(questions)
        .where(and(inArray(questions.id, questionIds), eq(questions.status, 'published'))),
      tx.select({ id: questionOptions.id, questionId: questionOptions.questionId, text: questionOptions.optionText, order: questionOptions.optionOrder })
        .from(questionOptions)
        .where(inArray(questionOptions.questionId, questionIds))
        .orderBy(questionOptions.questionId, questionOptions.optionOrder),
      tx.select({ questionId: questionAnswers.questionId, optionId: questionAnswers.optionId, answerNote: questionAnswers.answerNote })
        .from(questionAnswers)
        .where(inArray(questionAnswers.questionId, questionIds)),
    ])
    const questionsById = new Map(questionRows.map((question) => [question.id, question]))
    const optionsByQuestion = new Map<string, OptionSnapshot[]>()
    for (const option of optionRows) {
      const options = optionsByQuestion.get(option.questionId) ?? []
      options.push({ id: option.id, text: option.text, order: option.order })
      optionsByQuestion.set(option.questionId, options)
    }
    const answersByQuestion = new Map<string, string[]>()
    const answerNotesByQuestion = new Map<string, string[]>()
    for (const answer of answerRows) {
      const answers = answersByQuestion.get(answer.questionId) ?? []
      answers.push(answer.optionId)
      answersByQuestion.set(answer.questionId, answers)
      if (answer.answerNote?.trim()) {
        const notes = answerNotesByQuestion.get(answer.questionId) ?? []
        notes.push(answer.answerNote.trim())
        answerNotesByQuestion.set(answer.questionId, notes)
      }
    }
    const snapshots = examQuestionRows.flatMap((item, index) => {
      const question = questionsById.get(item.questionId)
      if (!question) return []
      return [{
        attemptId: attempt.id,
        questionId: question.id,
        position: index + 1,
        questionSnapshot: {
          text: question.text,
          type: question.type,
          difficulty: question.difficulty,
          explanation: question.explanation,
          answerNotes: [...new Set(answerNotesByQuestion.get(question.id) ?? [])],
        },
        optionsSnapshot: optionsByQuestion.get(question.id) ?? [],
        correctOptionIds: answersByQuestion.get(question.id) ?? [],
        marks: item.marks,
        negativeMarks: question.negativeMarks,
      }]
    })
    if (snapshots.length) await tx.insert(attemptQuestions).values(snapshots)
    attemptId = attempt.id
  })

  if (!attemptId) redirect('/exams')
  redirect(`/exams/attempt/${attemptId}`)
}

type OptionSnapshot = { id: string; text: string; order: number }
type QuestionSnapshot = { text: string; type: 'single_choice' | 'multiple_choice' | 'cq'; difficulty: string; explanation: string | null; answerNotes?: string[] }

export async function submitExam(formData: FormData) {
  const user = await requireSignedInUser()
  const attemptId = String(formData.get('attemptId') ?? '')
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) redirect('/exams')

  await db.transaction(async (tx) => {
    const [attempt] = await tx.select().from(examAttempts)
      .where(and(eq(examAttempts.id, attemptId), eq(examAttempts.studentId, user.id)))
      .for('update')
      .limit(1)
    if (!attempt || attempt.status !== 'in_progress') return
    if (Date.now() > attempt.expiresAt.getTime() + AUTO_SUBMIT_GRACE_MS) {
      await tx.update(examAttempts).set({ status: 'expired' }).where(eq(examAttempts.id, attemptId))
      return
    }
    const items = await tx.select().from(attemptQuestions)
      .where(eq(attemptQuestions.attemptId, attemptId))
      .orderBy(attemptQuestions.position)
    let total = 0
    let correct = 0
    let incorrect = 0
    let unanswered = 0
    const savedSelections: { attemptQuestionId: string; optionId: string }[] = []
    const savedTexts: { attemptQuestionId: string; answerText: string }[] = []

    for (const item of items) {
      const options = item.optionsSnapshot as OptionSnapshot[]
      const snapshot = item.questionSnapshot as QuestionSnapshot
      if (snapshot.type === 'cq') {
        const answerText = String(formData.get("question-" + item.id) ?? '').trim().slice(0, 10000)
        if (answerText) savedTexts.push({ attemptQuestionId: item.id, answerText })
        else unanswered += 1
        continue
      }
      const allowedIds = new Set(options.map((option) => option.id))
      const selected = [...new Set(formData.getAll(`question-${item.id}`).map(String))].filter((id) => allowedIds.has(id))
      const answerIds = new Set(item.correctOptionIds)
      const answered = selected.length > 0
      const isCorrect = answered && selected.length === answerIds.size && selected.every((id) => answerIds.has(id))
      if (isCorrect) {
        correct += 1
        total += item.marks
      } else if (answered) {
        incorrect += 1
        total -= item.negativeMarks
      } else {
        unanswered += 1
      }
      for (const optionId of selected) savedSelections.push({ attemptQuestionId: item.id, optionId })
    }

    if (savedSelections.length) await tx.insert(studentAnswerSelections).values(savedSelections).onConflictDoNothing()
    for (const answer of savedTexts) await tx.insert(studentAnswerTexts).values(answer).onConflictDoUpdate({ target: studentAnswerTexts.attemptQuestionId, set: { answerText: answer.answerText, savedAt: new Date() } })
    await tx.update(examAttempts).set({
      status: 'submitted',
      submittedAt: new Date(),
      totalMarks: Math.round(total * 100) / 100,
      correctCount: correct,
      incorrectCount: incorrect,
      unansweredCount: unanswered,
    }).where(eq(examAttempts.id, attemptId))
  })
  revalidatePath('/exams')
  redirect(`/exams/results/${attemptId}`)
}
