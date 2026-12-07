import { pgSchema, pgTable, uuid, text, smallint, integer, boolean, timestamp, date, numeric, jsonb, unique, primaryKey } from 'drizzle-orm/pg-core'

const neonAuthSchema = pgSchema('neon_auth')

export const authUsers = neonAuthSchema.table('user', {
  id: uuid('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  role: text('role'),
})

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow()

export const studentProfiles = pgTable('student_profiles', {
  userId: uuid('user_id').primaryKey(),
  studentCode: text('student_code').notNull().unique(),
  college: text('college'),
  hscYear: smallint('hsc_year').notNull(),
  academicGroup: text('academic_group').notNull(),
  guardianName: text('guardian_name'),
  guardianPhone: text('guardian_phone'),
  address: text('address'),
  status: text('status').notNull().default('active'),
  createdAt: createdAt(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const teacherProfiles = pgTable('teacher_profiles', {
  userId: uuid('user_id').primaryKey(),
  bio: text('bio'),
  status: text('status').notNull().default('active'),
  createdAt: createdAt(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const subjects = pgTable('subjects', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
  academicGroup: text('academic_group').notNull(),
  createdBy: uuid('created_by'),
  createdAt: createdAt(),
})

export const chapters = pgTable('chapters', {
  id: uuid('id').primaryKey().defaultRandom(),
  subjectId: uuid('subject_id').notNull(),
  name: text('name').notNull(),
  chapterNumber: integer('chapter_number').notNull(),
  createdAt: createdAt(),
})

export const courses = pgTable('courses', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  description: text('description'),
  subjectId: uuid('subject_id').notNull(),
  academicYearId: uuid('academic_year_id'),
  createdBy: uuid('created_by'),
  status: text('status').notNull().default('draft'),
  createdAt: createdAt(),
})

export const batches = pgTable('batches', {
  id: uuid('id').primaryKey().defaultRandom(),
  courseId: uuid('course_id').notNull(),
  name: text('name').notNull(),
  teacherId: uuid('teacher_id'),
  startsAt: date('starts_at'),
  endsAt: date('ends_at'),
  status: text('status').notNull().default('active'),
  createdAt: createdAt(),
})

export const enrollments = pgTable('enrollments', {
  id: uuid('id').primaryKey().defaultRandom(),
  studentId: uuid('student_id').notNull(),
  batchId: uuid('batch_id').notNull(),
  status: text('status').notNull().default('active'),
  enrolledAt: timestamp('enrolled_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [unique().on(table.studentId, table.batchId)])

export const lessons = pgTable('lessons', {
  id: uuid('id').primaryKey().defaultRandom(),
  chapterId: uuid('chapter_id').notNull(),
  courseId: uuid('course_id').notNull(),
  title: text('title').notNull(),
  summary: text('summary'),
  content: text('content'),
  videoUrl: text('video_url'),
  position: integer('position').notNull().default(0),
  status: text('status').notNull().default('draft'),
  createdBy: uuid('created_by'),
  createdAt: createdAt(),
})

export const lessonProgress = pgTable('lesson_progress', {
  id: uuid('id').primaryKey().defaultRandom(),
  lessonId: uuid('lesson_id').notNull(),
  studentId: uuid('student_id').notNull(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
}, (table) => [unique().on(table.lessonId, table.studentId)])

export const questions = pgTable('questions', {
  id: uuid('id').primaryKey().defaultRandom(),
  chapterId: uuid('chapter_id').notNull(),
  createdBy: uuid('created_by').notNull(),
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
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const questionOptions = pgTable('question_options', {
  id: uuid('id').primaryKey().defaultRandom(),
  questionId: uuid('question_id').notNull(),
  optionText: text('option_text').notNull(),
  optionOrder: smallint('option_order').notNull(),
}, (table) => [unique().on(table.questionId, table.optionOrder), unique().on(table.questionId, table.id)])

export const questionAnswers = pgTable('question_answers', {
  questionId: uuid('question_id').notNull(),
  optionId: uuid('option_id').notNull(),
}, (table) => [primaryKey({ columns: [table.questionId, table.optionId] })])

export const exams = pgTable('exams', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  description: text('description'),
  examType: text('exam_type').notNull(),
  createdBy: uuid('created_by').notNull(),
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
  examId: uuid('exam_id').notNull(),
  batchId: uuid('batch_id').notNull(),
}, (table) => [primaryKey({ columns: [table.examId, table.batchId] })])

export const examQuestions = pgTable('exam_questions', {
  examId: uuid('exam_id').notNull(),
  questionId: uuid('question_id').notNull(),
  position: integer('position').notNull(),
  marks: numeric('marks', { precision: 7, scale: 2, mode: 'number' }).notNull(),
}, (table) => [primaryKey({ columns: [table.examId, table.questionId] }), unique().on(table.examId, table.position)])

export const examAttempts = pgTable('exam_attempts', {
  id: uuid('id').primaryKey().defaultRandom(),
  examId: uuid('exam_id').notNull(),
  studentId: uuid('student_id').notNull(),
  attemptNumber: smallint('attempt_number').notNull(),
  status: text('status').notNull().default('in_progress'),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  submittedAt: timestamp('submitted_at', { withTimezone: true }),
  totalMarks: numeric('total_marks', { precision: 8, scale: 2, mode: 'number' }),
  correctCount: integer('correct_count').notNull().default(0),
  incorrectCount: integer('incorrect_count').notNull().default(0),
  unansweredCount: integer('unanswered_count').notNull().default(0),
}, (table) => [unique().on(table.examId, table.studentId, table.attemptNumber)])

export const attemptQuestions = pgTable('attempt_questions', {
  id: uuid('id').primaryKey().defaultRandom(),
  attemptId: uuid('attempt_id').notNull(),
  questionId: uuid('question_id').notNull(),
  position: integer('position').notNull(),
  questionSnapshot: jsonb('question_snapshot').notNull(),
  optionsSnapshot: jsonb('options_snapshot').notNull(),
  correctOptionIds: uuid('correct_option_ids').array().notNull(),
  marks: numeric('marks', { precision: 7, scale: 2, mode: 'number' }).notNull(),
  negativeMarks: numeric('negative_marks', { precision: 7, scale: 2, mode: 'number' }).notNull().default(0),
  markedForReview: boolean('marked_for_review').notNull().default(false),
}, (table) => [unique().on(table.attemptId, table.position), unique().on(table.attemptId, table.questionId)])

export const studentAnswerSelections = pgTable('student_answer_selections', {
  attemptQuestionId: uuid('attempt_question_id').notNull(),
  optionId: uuid('option_id').notNull(),
  savedAt: timestamp('saved_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [primaryKey({ columns: [table.attemptQuestionId, table.optionId] })])

export const announcements = pgTable('announcements', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  batchId: uuid('batch_id'),
  createdBy: uuid('created_by').notNull(),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  createdAt: createdAt(),
})

export const attendance = pgTable('attendance', {
  id: uuid('id').primaryKey().defaultRandom(),
  sessionId: uuid('session_id').notNull(),
  studentId: uuid('student_id').notNull(),
  status: text('status').notNull(),
  recordedBy: uuid('recorded_by').notNull(),
  recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [unique().on(table.sessionId, table.studentId)])

export const classSessions = pgTable('class_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  batchId: uuid('batch_id').notNull(),
  title: text('title').notNull(),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
  endsAt: timestamp('ends_at', { withTimezone: true }),
  location: text('location'),
  meetingUrl: text('meeting_url'),
  createdBy: uuid('created_by').notNull(),
  createdAt: createdAt(),
})

export const notifications = pgTable('notifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  readAt: timestamp('read_at', { withTimezone: true }),
  createdAt: createdAt(),
})
