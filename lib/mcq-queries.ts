import 'server-only'
import { and, asc, count, eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { questionAnswers, questionOptions, questions } from '@/lib/db/schema'

const mcqTypes = ['single_choice', 'multiple_choice']

export const questionBankClasses = [
  { value: 'ssc', label: 'SSC', description: 'Build your foundation with curriculum-focused practice.' },
  { value: 'hsc', label: 'HSC', description: 'Strengthen your HSC concepts, one topic at a time.' },
  { value: 'admission', label: 'Admission', description: 'Prepare for competitive university entrance exams.' },
] as const

export async function getMcqClassCounts() {
  return db.select({
    academicClass: questions.academicClass,
    questionCount: count(),
  }).from(questions)
    .where(and(eq(questions.status, 'published'), inArray(questions.questionType, mcqTypes)))
    .groupBy(questions.academicClass)
}

export async function getMcqTopicCatalog(academicClass: string) {
  return db.select({
    subject: questions.subjectName,
    topic: questions.topicName,
    questionCount: count(),
  }).from(questions)
    .where(and(
      eq(questions.academicClass, academicClass),
      eq(questions.status, 'published'),
      inArray(questions.questionType, mcqTypes),
    ))
    .groupBy(questions.subjectName, questions.topicName)
    .orderBy(questions.subjectName, questions.topicName)
}

export async function getMcqQuestionsForTopic(academicClass: string, subject: string, topic: string) {
  const questionRows = await db.select({
    id: questions.id,
    questionText: questions.questionText,
    difficulty: questions.difficulty,
    marks: questions.marks,
  }).from(questions)
    .where(and(
      eq(questions.academicClass, academicClass),
      eq(questions.subjectName, subject),
      eq(questions.topicName, topic),
      eq(questions.status, 'published'),
      inArray(questions.questionType, mcqTypes),
    ))
    .orderBy(asc(questions.createdAt))

  if (!questionRows.length) return []

  const questionIds = questionRows.map((question) => question.id)
  const [optionRows, answerRows] = await Promise.all([
    db.select({
      id: questionOptions.id,
      questionId: questionOptions.questionId,
      optionText: questionOptions.optionText,
      optionOrder: questionOptions.optionOrder,
    }).from(questionOptions)
      .where(inArray(questionOptions.questionId, questionIds))
      .orderBy(questionOptions.optionOrder),
    db.select({
      questionId: questionAnswers.questionId,
      optionId: questionAnswers.optionId,
      answerNote: questionAnswers.answerNote,
    }).from(questionAnswers)
      .where(inArray(questionAnswers.questionId, questionIds)),
  ])

  const optionsByQuestion = new Map<string, typeof optionRows>()
  for (const option of optionRows) {
    const options = optionsByQuestion.get(option.questionId) ?? []
    options.push(option)
    optionsByQuestion.set(option.questionId, options)
  }
  const answersByQuestion = new Map<string, typeof answerRows>()
  for (const answer of answerRows) {
    const answers = answersByQuestion.get(answer.questionId) ?? []
    answers.push(answer)
    answersByQuestion.set(answer.questionId, answers)
  }

  return questionRows.map((question) => ({
    ...question,
    options: optionsByQuestion.get(question.id) ?? [],
    correctOptionIds: (answersByQuestion.get(question.id) ?? []).map((answer) => answer.optionId),
    answerNotes: [...new Set((answersByQuestion.get(question.id) ?? [])
      .map((answer) => answer.answerNote)
      .filter((note): note is string => Boolean(note)))],
  }))
}
