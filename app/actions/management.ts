'use server'

import { and, desc, eq, inArray } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { randomUUID } from 'node:crypto'
import { requireAdmin } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { announcements, attendance, authUsers, batches, chapters, classSessions, courses, examBatches, examQuestions, exams, lessons, questionAnswers, questionOptions, questions, studentProfiles, subjects } from '@/lib/db/schema'
import { getYouTubeVideoId } from '@/lib/youtube'

export type ActionState = { message?: string; error?: string }
const groups = ['science', 'business', 'humanities', 'all'] as const
const questionClasses = ['ssc', 'hsc', 'admission'] as const
const courseSubjects: Record<string, { name: string; code: string }> = {
  Physics: { name: 'Physics', code: 'PHY' },
  Chemistry: { name: 'Chemistry', code: 'CHEM' },
  Mathematics: { name: 'Mathematics', code: 'MATH' },
  Biology: { name: 'Biology', code: 'BIO' },
  Bangla: { name: 'Bangla', code: 'BAN' },
  English: { name: 'English', code: 'ENG' },
  ICT: { name: 'ICT', code: 'ICT' },
}

export async function createCourseAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireAdmin()
  const selectedSubject = String(formData.get('subjectName') ?? '').trim()
  const otherSubjectName = String(formData.get('otherSubjectName') ?? '').trim()
  const subjectName = selectedSubject === 'Other' ? otherSubjectName : (courseSubjects[selectedSubject]?.name ?? '')
  const academicClass = String(formData.get('academicClass') ?? '')
  const topicName = String(formData.get('topicName') ?? '').trim()
  const academicGroup = String(formData.get('academicGroup') ?? '')
  const title = String(formData.get('title') ?? '').trim()
  const description = String(formData.get('description') ?? '').trim()
  const batchName = String(formData.get('batchName') ?? '').trim()
  if (!subjectName || subjectName.length < 2 || subjectName.length > 100) return { error: 'Choose a subject or enter an other subject name.' }
  if (!questionClasses.includes(academicClass as (typeof questionClasses)[number])) return { error: 'Choose a class.' }
  if (topicName.length < 2 || topicName.length > 120) return { error: 'Enter a topic name.' }
  const subjectCode = selectedSubject === 'Other'
    ? subjectName.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 16)
    : courseSubjects[selectedSubject].code
  if (!/^[A-Z0-9_-]{2,16}$/.test(subjectCode)) return { error: 'Enter a valid subject name.' }
  if (!groups.includes(academicGroup as (typeof groups)[number])) return { error: 'Choose a study group.' }
  if (title.length < 3 || title.length > 120 || batchName.length < 2 || batchName.length > 80) return { error: 'Check the course and class names.' }
  if (description.length > 1000) return { error: 'Keep the course description under 1,000 characters.' }

  try {
    await db.transaction(async (tx) => {
      let [subject] = await tx.select({ id: subjects.id }).from(subjects).where(eq(subjects.name, subjectName)).limit(1)
      if (!subject) {
        ;[subject] = await tx.insert(subjects).values({ name: subjectName, code: subjectCode, academicGroup, createdBy: user.id }).returning({ id: subjects.id })
      }
      if (!subject) throw new Error('Could not create the subject.')

      let [chapter] = await tx.select({ id: chapters.id }).from(chapters).where(and(eq(chapters.subjectId, subject.id), eq(chapters.name, topicName))).limit(1)
      if (!chapter) {
        const [lastChapter] = await tx.select({ chapterNumber: chapters.chapterNumber }).from(chapters).where(eq(chapters.subjectId, subject.id)).orderBy(desc(chapters.chapterNumber)).limit(1)
        ;[chapter] = await tx.insert(chapters).values({ subjectId: subject.id, name: topicName, chapterNumber: (lastChapter?.chapterNumber ?? 0) + 1 }).returning({ id: chapters.id })
      }
      const [course] = await tx.insert(courses).values({
        title,
        description: description || null,
        subjectId: subject.id,
        academicClass,
        topicName,
        createdBy: user.id,
        status: 'published',
      }).returning({ id: courses.id })
      if (!course || !chapter) throw new Error('Could not create the course.')
      await tx.insert(batches).values({ courseId: course.id, name: batchName, status: 'active' })
    })
  } catch {
    return { error: 'Could not create this course. The subject code may already be in use.' }
  }
  revalidatePath('/manage')
  revalidatePath('/courses')
  return { message: 'Course and class created.' }
}

export async function createLessonAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireAdmin()
  const courseId = String(formData.get('courseId') ?? '')
  const title = String(formData.get('title') ?? '').trim()
  const summary = String(formData.get('summary') ?? '').trim()
  const content = String(formData.get('content') ?? '').trim()
  const videoUrl = String(formData.get('videoUrl') ?? '').trim()
  const videoId = getYouTubeVideoId(videoUrl)
  if (!/^[0-9a-f-]{36}$/i.test(courseId) || title.length < 3 || title.length > 160 || summary.length > 500 || content.length > 20_000 || !videoId) return { error: 'Check the lesson details, content length, and YouTube video link.' }
  const [course] = await db.select({ id: courses.id, subjectId: courses.subjectId }).from(courses).where(eq(courses.id, courseId)).limit(1)
  if (!course) return { error: 'That course could not be found.' }
  const [chapter] = await db.select({ id: chapters.id }).from(chapters).where(and(eq(chapters.subjectId, course.subjectId), eq(chapters.chapterNumber, 1))).limit(1)
  if (!chapter) return { error: 'This course is missing its first chapter.' }
  await db.insert(lessons).values({ courseId, chapterId: chapter.id, title, summary: summary || null, content: content || null, videoUrl: `https://www.youtube.com/watch?v=${videoId}`, status: 'published', createdBy: user.id })
  revalidatePath('/manage')
  revalidatePath('/courses')
  revalidatePath(`/courses/${courseId}`)
  revalidatePath('/')
  return { message: 'Lesson added to the course.' }
}

export async function updateLessonAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin()
  const lessonId = String(formData.get('lessonId') ?? '')
  const title = String(formData.get('title') ?? '').trim()
  const summary = String(formData.get('summary') ?? '').trim()
  const content = String(formData.get('content') ?? '').trim()
  const videoUrl = String(formData.get('videoUrl') ?? '').trim()
  const videoId = videoUrl ? getYouTubeVideoId(videoUrl) : null
  if (!/^[0-9a-f-]{36}$/i.test(lessonId) || title.length < 3 || title.length > 160 || summary.length > 500 || content.length > 20_000 || (videoUrl && !videoId)) {
    return { error: 'Check the lesson details, content length, and YouTube video link.' }
  }
  const [lesson] = await db.update(lessons)
    .set({ title, summary: summary || null, content: content || null, videoUrl: videoId ? `https://www.youtube.com/watch?v=${videoId}` : null })
    .where(eq(lessons.id, lessonId))
    .returning({ courseId: lessons.courseId })
  if (!lesson) return { error: 'That lesson could not be found.' }
  revalidatePath('/manage')
  revalidatePath('/courses')
  revalidatePath(`/courses/${lesson.courseId}`)
  revalidatePath('/')
  return { message: 'Lesson updated.' }
}

export async function deleteLessonAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin()
  const lessonId = String(formData.get('lessonId') ?? '')
  if (!/^[0-9a-f-]{36}$/i.test(lessonId)) return { error: 'Choose a valid lesson to delete.' }
  const [lesson] = await db.delete(lessons).where(eq(lessons.id, lessonId)).returning({ courseId: lessons.courseId })
  if (!lesson) return { error: 'That lesson could not be found.' }
  revalidatePath('/manage')
  revalidatePath('/courses')
  revalidatePath(`/courses/${lesson.courseId}`)
  revalidatePath('/')
  return { message: 'Lesson deleted.' }
}

export async function createQuestionAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireAdmin()
  const chapterId = String(formData.get('chapterId') ?? '')
  const academicClass = String(formData.get('class') ?? '')
  const questionText = String(formData.get('questionText') ?? '').trim()
  const answerNote = String(formData.get('answerNote') ?? '').trim()
  const questionType = String(formData.get('questionType') ?? '')
  const difficulty = String(formData.get('difficulty') ?? '')
  const marks = Number(formData.get('marks'))
  const negativeMarks = Number(formData.get('negativeMarks'))
  const options = [1, 2, 3, 4].map((index) => String(formData.get(`option${index}`) ?? '').trim()).filter(Boolean)
  const correctIndexes = [1, 2, 3, 4].filter((index) => formData.get(`correct${index}`) === 'on')
  if (!/^[0-9a-f-]{36}$/i.test(chapterId) || questionText.length < 5 || questionText.length > 2_000) return { error: 'Enter a valid question.' }
  if (!questionClasses.includes(academicClass as (typeof questionClasses)[number])) return { error: 'Choose a class for this question.' }
  if (!['single_choice', 'multiple_choice', 'cq'].includes(questionType) || !['easy', 'medium', 'hard'].includes(difficulty)) return { error: 'Choose a question type and difficulty.' }
  if (answerNote.length > 2_000) return { error: 'Keep the answer note under 2,000 characters.' }
  if (questionType === 'cq' && answerNote) return { error: 'Answer notes are only available for multiple-choice questions.' }
  if (questionType === 'cq' && (options.length || correctIndexes.length)) return { error: 'CQ questions must not have MCQ options.' }
  if (questionType !== 'cq' && options.length < 2 || options.length > 4 || correctIndexes.length < 1 || (questionType === 'single_choice' && correctIndexes.length !== 1)) return { error: 'Add two to four options and mark the correct answer.' }
  if (questionType !== 'cq' && correctIndexes.some((index) => !options[index - 1])) return { error: 'The correct answer must have an option.' }
  if (!Number.isFinite(marks) || marks <= 0 || marks > 100 || !Number.isFinite(negativeMarks) || negativeMarks < 0 || negativeMarks > marks) return { error: 'Check the marks and negative marks.' }
  const [chapter] = await db.select({
    id: chapters.id,
    topicName: chapters.name,
    subjectName: subjects.name,
  }).from(chapters)
    .innerJoin(subjects, eq(chapters.subjectId, subjects.id))
    .where(eq(chapters.id, chapterId))
    .limit(1)
  if (!chapter) return { error: 'Choose a valid topic.' }

  try {
    await db.transaction(async (tx) => {
      const [question] = await tx.insert(questions).values({
        chapterId,
        academicClass,
        subjectName: chapter.subjectName,
        topicName: chapter.topicName,
        createdBy: user.id,
        questionText,
        questionType,
        difficulty,
        marks,
        negativeMarks,
        status: 'published',
      }).returning({ id: questions.id })
      if (!question) throw new Error('Could not create the question.')
      const inserted = await tx.insert(questionOptions).values(options.map((optionText, index) => ({ questionId: question.id, optionText, optionOrder: index + 1 }))).returning({ id: questionOptions.id })
      const correctIds = correctIndexes.map((optionIndex) => inserted[optionIndex - 1]?.id).filter((id): id is string => Boolean(id))
      await tx.insert(questionAnswers).values(correctIds.map((optionId) => ({ questionId: question.id, optionId, answerNote: answerNote || null })))
    })
  } catch {
    return { error: 'The question could not be saved. Please review the form and try again.' }
  }
  revalidatePath('/manage')
  revalidatePath('/mcq')
  return { message: 'Question added to the bank.' }
}

export async function importQuestionsJsonAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireAdmin()
  const chapterId = String(formData.get('chapterId') ?? '')
  const academicClass = String(formData.get('class') ?? '')
  const file = formData.get('file')
  if (!/^[0-9a-f-]{36}$/i.test(chapterId)) return { error: 'Choose a chapter for these questions.' }
  if (!questionClasses.includes(academicClass as (typeof questionClasses)[number])) return { error: 'Choose a class for these questions.' }
  if (!(file instanceof File) || !file.size) return { error: 'Choose a JSON file to upload.' }
  if (file.size > 1_000_000) return { error: 'Keep the JSON file under 1 MB.' }

  let parsed: unknown
  try {
    parsed = JSON.parse(await file.text())
  } catch {
    return { error: 'The uploaded file is not valid JSON.' }
  }
  const entries = Array.isArray(parsed) ? parsed : [parsed]
  if (!entries.length || entries.length > 500) return { error: 'Upload between 1 and 500 questions at a time.' }

  const importedQuestions: { id: string; questionText: string; options: string[]; correctIndex: number; answerNote: string | null }[] = []
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return { error: 'Each JSON entry must be a question object.' }
    const item = entry as Record<string, unknown>
    const questionText = typeof item.question === 'string' ? item.question.trim() : ''
    const optionObject = item.options
    const answer = typeof item.answer === 'string' ? item.answer : ''
    const answerNote = item.answer_note === undefined ? null : item.answer_note
    if (questionText.length < 5 || questionText.length > 2_000 || !optionObject || typeof optionObject !== 'object' || Array.isArray(optionObject)) {
      return { error: 'Each question needs text (5–2,000 characters) and an options object.' }
    }
    if (answerNote !== null && (typeof answerNote !== 'string' || answerNote.length > 2_000)) {
      return { error: 'Answer notes must be text under 2,000 characters.' }
    }
    const optionRecord = optionObject as Record<string, unknown>
    const optionKeys = Object.keys(optionRecord)
    if (optionKeys.length < 2 || optionKeys.length > 4 || optionKeys.some((key) => !['A', 'B', 'C', 'D'].includes(key))) {
      return { error: 'Each question needs two to four options labeled A, B, C, or D.' }
    }
    const orderedKeys = ['A', 'B', 'C', 'D'].filter((key) => Object.prototype.hasOwnProperty.call(optionRecord, key))
    const options = orderedKeys.map((key) => optionRecord[key])
    if (!options.every((option): option is string => typeof option === 'string' && Boolean(option.trim()) && option.length <= 500)) {
      return { error: 'Each option must be non-empty text under 500 characters.' }
    }
    const correctIndex = orderedKeys.indexOf(answer)
    if (correctIndex < 0) return { error: 'Each answer must match one of its option labels (A, B, C, or D).' }
    importedQuestions.push({
      id: randomUUID(),
      questionText,
      options: options.map((option) => option.trim()),
      correctIndex,
      answerNote: typeof answerNote === 'string' && answerNote.trim() ? answerNote.trim() : null,
    })
  }

  const [chapter] = await db.select({
    id: chapters.id,
    topicName: chapters.name,
    subjectName: subjects.name,
  }).from(chapters)
    .innerJoin(subjects, eq(chapters.subjectId, subjects.id))
    .where(eq(chapters.id, chapterId))
    .limit(1)
  if (!chapter) return { error: 'That chapter could not be found.' }

  try {
    await db.transaction(async (tx) => {
      await tx.insert(questions).values(importedQuestions.map((item) => ({
        id: item.id,
        chapterId,
        academicClass,
        subjectName: chapter.subjectName,
        topicName: chapter.topicName,
        createdBy: user.id,
        questionText: item.questionText,
        questionType: 'single_choice',
        difficulty: 'medium',
        marks: 1,
        negativeMarks: 0,
        status: 'published',
      })))
      const insertedOptions = await tx.insert(questionOptions).values(importedQuestions.flatMap((item) =>
        item.options.map((optionText, index) => ({
          questionId: item.id,
          optionText,
          optionOrder: index + 1,
        })),
      )).returning({ id: questionOptions.id, questionId: questionOptions.questionId, order: questionOptions.optionOrder })
      const optionsByQuestionAndOrder = new Map(insertedOptions.map((option) => [`${option.questionId}:${option.order}`, option.id]))
      const answers = importedQuestions.map((item) => {
        const optionId = optionsByQuestionAndOrder.get(`${item.id}:${item.correctIndex + 1}`)
        if (!optionId) throw new Error('Could not save an imported answer.')
        return { questionId: item.id, optionId, answerNote: item.answerNote }
      })
      await tx.insert(questionAnswers).values(answers)
    })
  } catch {
    return { error: 'The questions could not be imported. Please try again.' }
  }
  revalidatePath('/manage')
  revalidatePath('/mcq')
  return { message: `${importedQuestions.length} question${importedQuestions.length === 1 ? '' : 's'} imported successfully.` }
}

export async function updateQuestionAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin()
  const id = String(formData.get('questionId') ?? '')
  const questionText = String(formData.get('questionText') ?? '').trim()
  const academicClass = String(formData.get('class') ?? '')
  const difficulty = String(formData.get('difficulty') ?? '')
  const status = String(formData.get('status') ?? '')
  if (!/^[0-9a-f-]{36}$/i.test(id) || questionText.length < 5 || !questionClasses.includes(academicClass as (typeof questionClasses)[number]) || !['easy', 'medium', 'hard'].includes(difficulty) || !['draft', 'published', 'archived'].includes(status)) return { error: 'Check the question details.' }
  await db.update(questions).set({ questionText, academicClass, difficulty, status, updatedAt: new Date() }).where(eq(questions.id, id))
  revalidatePath('/manage'); revalidatePath('/exams'); revalidatePath('/mcq'); return { message: 'Question updated.' }
}

export async function deleteQuestionAction(formData: FormData) {
  await requireAdmin()
  const id = String(formData.get('questionId') ?? '')
  if (!/^[0-9a-f-]{36}$/i.test(id)) return
  await db.update(questions).set({ status: 'archived', updatedAt: new Date() }).where(eq(questions.id, id))
  revalidatePath('/manage'); revalidatePath('/mcq')
}

export async function createExamAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireAdmin()
  const title = String(formData.get('title') ?? '').trim()
  const description = String(formData.get('description') ?? '').trim()
  const batchId = String(formData.get('batchId') ?? '')
  const durationMinutes = Number(formData.get('durationMinutes'))
  const maxAttempts = Number(formData.get('maxAttempts'))
  const startsAtValue = String(formData.get('startsAt') ?? '')
  const questionIds = [...new Set(formData.getAll('questionIds').map(String))]
  if (title.length < 3 || title.length > 120 || description.length > 1000) return { error: 'Check the exam title and description.' }
  if (!/^[0-9a-f-]{36}$/i.test(batchId) || !Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 300 || !Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 5) return { error: 'Choose a class, valid duration, and attempt limit.' }
  if (!questionIds.length || questionIds.length > 60 || questionIds.some((id) => !/^[0-9a-f-]{36}$/i.test(id))) return { error: 'Select between one and 60 questions.' }
  const [batch] = await db.select({ id: batches.id }).from(batches).where(and(eq(batches.id, batchId), eq(batches.status, 'active'))).limit(1)
  const availableQuestions = await db.select({ id: questions.id, marks: questions.marks }).from(questions)
    .where(and(inArray(questions.id, questionIds), eq(questions.status, 'published')))
  if (!batch || availableQuestions.length !== questionIds.length) return { error: 'One or more selected questions or classes are unavailable.' }
  const startsAt = startsAtValue ? new Date(startsAtValue) : null
  if (startsAt && Number.isNaN(startsAt.getTime())) return { error: 'Choose a valid start time.' }

  try {
    await db.transaction(async (tx) => {
      const [exam] = await tx.insert(exams).values({
        title,
        description: description || null,
        examType: startsAt ? 'scheduled' : 'practice',
        createdBy: user.id,
        durationMinutes,
        startsAt,
        status: 'published',
        maxAttempts,
        allowResume: true,
        feedbackReleasePolicy: 'after_submit',
        scoringPolicy: 'all_or_nothing',
      }).returning({ id: exams.id })
      if (!exam) throw new Error('Could not create the exam.')
      await tx.insert(examBatches).values({ examId: exam.id, batchId })
      await tx.insert(examQuestions).values(availableQuestions.map((question, index) => ({ examId: exam.id, questionId: question.id, position: index + 1, marks: question.marks })))
    })
  } catch {
    return { error: 'The exam could not be saved. Please try again.' }
  }
  revalidatePath('/manage')
  revalidatePath('/exams')
  revalidatePath('/')
  return { message: 'Exam published to the selected class.' }
}

export async function createClassSessionAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireAdmin()
  const batchId = String(formData.get('batchId') ?? '')
  const title = String(formData.get('title') ?? '').trim()
  const startsAt = new Date(String(formData.get('startsAt') ?? ''))
  const endsAtValue = String(formData.get('endsAt') ?? '')
  const endsAt = endsAtValue ? new Date(endsAtValue) : null
  const location = String(formData.get('location') ?? '').trim()
  const meetingUrl = String(formData.get('meetingUrl') ?? '').trim()
  if (!/^[0-9a-f-]{36}$/i.test(batchId) || title.length < 3 || title.length > 120 || Number.isNaN(startsAt.getTime())) return { error: 'Check the class title, class, and start time.' }
  if (endsAt && (Number.isNaN(endsAt.getTime()) || endsAt <= startsAt)) return { error: 'The class end time must be after its start time.' }
  if (location.length > 160) return { error: 'Keep the location under 160 characters.' }
  if (meetingUrl) {
    try {
      if (new URL(meetingUrl).protocol !== 'https:') return { error: 'Meeting links must use HTTPS.' }
    } catch { return { error: 'Enter a valid secure meeting link.' }
    }
  }
  const [batch] = await db.select({ id: batches.id }).from(batches).where(and(eq(batches.id, batchId), eq(batches.status, 'active'))).limit(1)
  if (!batch) return { error: 'That class could not be found.' }
  await db.insert(classSessions).values({ batchId, title, startsAt, endsAt, location: location || null, meetingUrl: meetingUrl || null, createdBy: user.id })
  revalidatePath('/manage')
  revalidatePath('/attendance')
  return { message: 'Class session scheduled.' }
}

export async function recordAttendanceAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireAdmin()
  const sessionId = String(formData.get('sessionId') ?? '')
  const studentId = String(formData.get('studentId') ?? '')
  const status = String(formData.get('status') ?? '')
  if (!/^[0-9a-f-]{36}$/i.test(sessionId) || !/^[0-9a-f-]{36}$/i.test(studentId) || !['present', 'absent', 'late', 'excused'].includes(status)) return { error: 'Choose a valid session, student, and attendance status.' }
  const [session, student] = await Promise.all([
    db.select({ id: classSessions.id }).from(classSessions).where(eq(classSessions.id, sessionId)).limit(1),
    db.select({ userId: studentProfiles.userId }).from(studentProfiles).where(and(eq(studentProfiles.userId, studentId), eq(studentProfiles.status, 'active'))).limit(1),
  ])
  if (!session.length || !student.length) return { error: 'That session or active student could not be found.' }
  await db.insert(attendance).values({ sessionId, studentId, status, recordedBy: user.id })
    .onConflictDoUpdate({ target: [attendance.sessionId, attendance.studentId], set: { status, recordedBy: user.id, recordedAt: new Date() } })
  revalidatePath('/manage')
  revalidatePath('/attendance')
  return { message: 'Attendance saved.' }
}

export async function createAnnouncementAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireAdmin()
  const title = String(formData.get('title') ?? '').trim()
  const body = String(formData.get('body') ?? '').trim()
  if (title.length < 3 || title.length > 120 || body.length < 3 || body.length > 2_000) return { error: 'Check the announcement title and message.' }
  await db.insert(announcements).values({ title, body, createdBy: user.id, publishedAt: new Date() })
  revalidatePath('/manage')
  revalidatePath('/announcements')
  revalidatePath('/')
  return { message: 'Announcement published.' }
}
