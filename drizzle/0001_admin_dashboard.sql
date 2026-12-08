CREATE TABLE "student_answer_texts" (
  "attempt_question_id" uuid PRIMARY KEY NOT NULL,
  "answer_text" text NOT NULL,
  "saved_at" timestamp with time zone DEFAULT now() NOT NULL
);