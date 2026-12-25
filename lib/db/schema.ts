import {
  pgSchema, pgTable, uuid, text, smallint, integer, boolean, timestamp, date, check,
  numeric, jsonb, unique, primaryKey, foreignKey, index,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

const neonAuthSchema = pgSchema('neon_auth')

export const authUsers = neonAuthSchema.table('user', {
  id: uuid('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  role: text('role'),
})

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())

export const studentProfiles = pgTable('student_profiles', {
  userId: uuid('user_id').primaryKey().references(() => authUsers.id, { onDelete: 'cascade' }),
  studentCode: text('student_code').notNull().unique(),
  college: text('college'),
  hscYear: smallint('hsc_year').notNull(),
  academicGroup: text('academic_group').notNull(),
  guardianName: text('guardian_name'),
  guardianPhone: text('guardian_phone'),
  address: text('address'),
  status: text('status').notNull().default('active'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const siteActivityDaily = pgTable('site_activity_daily', {
  userId: uuid('user_id').notNull().references(() => authUsers.id, { onDelete: 'cascade' }),
  activityDate: date('activity_date').notNull(),
  activeSeconds: integer('active_seconds').notNull().default(0),
  updatedAt: updatedAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.activityDate] })])

export const teacherProfiles = pgTable('teacher_profiles', {
  userId: uuid('user_id').primaryKey().references(() => authUsers.id, { onDelete: 'cascade' }),
  bio: text('bio'),
  status: text('status').notNull().default('active'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const subjects = pgTable('subjects', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
  academicGroup: text('academic_group').notNull(),
  createdBy: uuid('created_by').references(() => authUsers.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
})

export const chapters = pgTable('chapters', {
  id: uuid('id').primaryKey().defaultRandom(),
  subjectId: uuid('subject_id').notNull().references(() => subjects.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  chapterNumber: integer('chapter_number').notNull(),
  createdAt: createdAt(),
}, (t) => [unique().on(t.subjectId, t.chapterNumber)])

export const courses = pgTable('courses', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  description: text('description'),
  subjectId: uuid('subject_id').notNull().references(() => subjects.id),
  academicClass: text('class'),
  topicName: text('topic_name'),
  academicYearId: uuid('academic_year_id'), // add .references() once an academic_years table exists
  createdBy: uuid('created_by').references(() => authUsers.id, { onDelete: 'set null' }),
  status: text('status').notNull().default('draft'),
  createdAt: createdAt(),
}, (t) => [index().on(t.subjectId)])

export const batches = pgTable('batches', {
  id: uuid('id').primaryKey().defaultRandom(),
  courseId: uuid('course_id').notNull().references(() => courses.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  teacherId: uuid('teacher_id').references(() => teacherProfiles.userId, { onDelete: 'set null' }),
  startsAt: date('starts_at'),
  endsAt: date('ends_at'),
  status: text('status').notNull().default('active'),
  createdAt: createdAt(),
}, (t) => [index().on(t.courseId), index().on(t.teacherId)])

export const enrollments = pgTable('enrollments', {
  id: uuid('id').primaryKey().defaultRandom(),
  studentId: uuid('student_id').notNull().references(() => studentProfiles.userId, { onDelete: 'cascade' }),
  batchId: uuid('batch_id').notNull().references(() => batches.id, { onDelete: 'cascade' }),
  status: text('status').notNull().default('active'),
  enrolledAt: timestamp('enrolled_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [unique().on(t.studentId, t.batchId), index().on(t.batchId), index().on(t.studentId, t.status)])

export const lessons = pgTable('lessons', {
  id: uuid('id').primaryKey().defaultRandom(),
  chapterId: uuid('chapter_id').notNull().references(() => chapters.id, { onDelete: 'cascade' }),
  courseId: uuid('course_id').notNull().references(() => courses.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  summary: text('summary'),
  content: text('content'),
  videoUrl: text('video_url'),
  position: integer('position').notNull().default(0),
  status: text('status').notNull().default('draft'),
  createdBy: uuid('created_by').references(() => authUsers.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
}, (t) => [index().on(t.courseId), index().on(t.chapterId)])

export const lessonProgress = pgTable('lesson_progress', {
  id: uuid('id').primaryKey().defaultRandom(),
  lessonId: uuid('lesson_id').notNull().references(() => lessons.id, { onDelete: 'cascade' }),
  studentId: uuid('student_id').notNull().references(() => studentProfiles.userId, { onDelete: 'cascade' }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
}, (t) => [unique().on(t.lessonId, t.studentId), index().on(t.studentId, t.lessonId)])

export const questions = pgTable('questions', {
  id: uuid('id').primaryKey().defaultRandom(),
  chapterId: uuid('chapter_id').notNull().references(() => chapters.id),
  academicClass: text('class').notNull().default('hsc'),
  subjectName: text('subject').notNull(),
  topicName: text('topic_name').notNull(),
  createdBy: uuid('created_by').notNull().references(() => authUsers.id),
  questionText: text('question_text').notNull(),
  questionType: text('question_type').notNull(),
  difficulty: text('difficulty').notNull(),
  explanation: text('explanation'),
  sourceName: text('source_name'),
  sourceYear: smallint('source_year'),
  marks: numeric('marks', { precision: 7, scale: 2, mode: 'number' }).notNull().default(1),
  negativeMarks: numeric('negative_marks', { precision: 7, scale: 2, mode: 'number' }).notNull().default(0),
  status: text('status').notNull().default('draft'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  index().on(t.chapterId),
  index().on(t.academicClass, t.subjectName, t.topicName),
  check('questions_class_check', sql`${t.academicClass} in ('ssc', 'hsc', 'admission')`),
])

export const questionOptions = pgTable('question_options', {
  id: uuid('id').primaryKey().defaultRandom(),
  questionId: uuid('question_id').notNull().references(() => questions.id, { onDelete: 'cascade' }),
  optionText: text('option_text').notNull(),
  optionOrder: smallint('option_order').notNull(),
}, (t) => [unique().on(t.questionId, t.optionOrder), unique().on(t.questionId, t.id)])

export const questionAnswers = pgTable('question_answers', {
  questionId: uuid('question_id').notNull().references(() => questions.id, { onDelete: 'cascade' }),
  optionId: uuid('option_id').notNull(),
  answerNote: text('answer_note'),
}, (t) => [
  primaryKey({ columns: [t.questionId, t.optionId] }),
  // guarantees the correct option belongs to the same question
  foreignKey({ columns: [t.questionId, t.optionId], foreignColumns: [questionOptions.questionId, questionOptions.id] })
    .onDelete('cascade'),
])

export const exams = pgTable('exams', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  description: text('description'),
  examType: text('exam_type').notNull(),
  createdBy: uuid('created_by').notNull().references(() => authUsers.id),
  durationMinutes: integer('duration_minutes').notNull(),
  startsAt: timestamp('starts_at', { withTimezone: true }),
  endsAt: timestamp('ends_at', { withTimezone: true }),
  status: text('status').notNull().default('draft'),
  maxAttempts: smallint('max_attempts').notNull().default(1),
  allowResume: boolean('allow_resume').notNull().default(true),
  feedbackReleasePolicy: text('feedback_release_policy').notNull().default('after_submit'),
  scoringPolicy: text('scoring_policy').notNull().default('all_or_nothing'),
  createdAt: createdAt(),
})

export const examBatches = pgTable('exam_batches', {
  examId: uuid('exam_id').notNull().references(() => exams.id, { onDelete: 'cascade' }),
  batchId: uuid('batch_id').notNull().references(() => batches.id, { onDelete: 'cascade' }),
}, (t) => [primaryKey({ columns: [t.examId, t.batchId] }), index().on(t.batchId, t.examId)])

export const examQuestions = pgTable('exam_questions', {
  examId: uuid('exam_id').notNull().references(() => exams.id, { onDelete: 'cascade' }),
  questionId: uuid('question_id').notNull().references(() => questions.id),
  position: integer('position').notNull(),
  marks: numeric('marks', { precision: 7, scale: 2, mode: 'number' }).notNull(),
}, (t) => [primaryKey({ columns: [t.examId, t.questionId] }), unique().on(t.examId, t.position)])

export const examAttempts = pgTable('exam_attempts', {
  id: uuid('id').primaryKey().defaultRandom(),
  examId: uuid('exam_id').notNull().references(() => exams.id),
  studentId: uuid('student_id').notNull().references(() => studentProfiles.userId),
  attemptNumber: smallint('attempt_number').notNull(),
  status: text('status').notNull().default('in_progress'),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  submittedAt: timestamp('submitted_at', { withTimezone: true }),
  totalMarks: numeric('total_marks', { precision: 8, scale: 2, mode: 'number' }),
  correctCount: integer('correct_count').notNull().default(0),
  incorrectCount: integer('incorrect_count').notNull().default(0),
  unansweredCount: integer('unanswered_count').notNull().default(0),
}, (t) => [unique().on(t.examId, t.studentId, t.attemptNumber), index().on(t.studentId)])

export const attemptQuestions = pgTable('attempt_questions', {
  id: uuid('id').primaryKey().defaultRandom(),
  attemptId: uuid('attempt_id').notNull().references(() => examAttempts.id, { onDelete: 'cascade' }),
  questionId: uuid('question_id').notNull().references(() => questions.id),
  position: integer('position').notNull(),
  questionSnapshot: jsonb('question_snapshot').notNull(),
  optionsSnapshot: jsonb('options_snapshot').notNull(),
  correctOptionIds: uuid('correct_option_ids').array().notNull(),
  marks: numeric('marks', { precision: 7, scale: 2, mode: 'number' }).notNull(),
  negativeMarks: numeric('negative_marks', { precision: 7, scale: 2, mode: 'number' }).notNull().default(0),
  markedForReview: boolean('marked_for_review').notNull().default(false),
}, (t) => [unique().on(t.attemptId, t.position), unique().on(t.attemptId, t.questionId)])

export const studentAnswerSelections = pgTable('student_answer_selections', {
  attemptQuestionId: uuid('attempt_question_id').notNull().references(() => attemptQuestions.id, { onDelete: 'cascade' }),
  // option IDs live in the JSON snapshot, so no FK to question_options here
  optionId: uuid('option_id').notNull(),
  savedAt: timestamp('saved_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.attemptQuestionId, t.optionId] })])

export const studentAnswerTexts = pgTable('student_answer_texts', {
  attemptQuestionId: uuid('attempt_question_id').primaryKey().references(() => attemptQuestions.id, { onDelete: 'cascade' }),
  answerText: text('answer_text').notNull(),
  savedAt: timestamp('saved_at', { withTimezone: true }).notNull().defaultNow(),
})

export const announcements = pgTable('announcements', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  batchId: uuid('batch_id').references(() => batches.id, { onDelete: 'cascade' }),
  createdBy: uuid('created_by').notNull().references(() => authUsers.id),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [index().on(t.batchId)])

export const classSessions = pgTable('class_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  batchId: uuid('batch_id').notNull().references(() => batches.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
  endsAt: timestamp('ends_at', { withTimezone: true }),
  location: text('location'),
  meetingUrl: text('meeting_url'),
  createdBy: uuid('created_by').notNull().references(() => authUsers.id),
  createdAt: createdAt(),
}, (t) => [index().on(t.batchId)])

export const attendance = pgTable('attendance', {
  id: uuid('id').primaryKey().defaultRandom(),
  sessionId: uuid('session_id').notNull().references(() => classSessions.id, { onDelete: 'cascade' }),
  studentId: uuid('student_id').notNull().references(() => studentProfiles.userId, { onDelete: 'cascade' }),
  status: text('status').notNull(),
  recordedBy: uuid('recorded_by').notNull().references(() => authUsers.id),
  recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [unique().on(t.sessionId, t.studentId), index().on(t.studentId, t.status)])

export const notifications = pgTable('notifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => authUsers.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  body: text('body').notNull(),
  readAt: timestamp('read_at', { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [index().on(t.userId)])