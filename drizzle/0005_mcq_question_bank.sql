ALTER TABLE "questions" ADD COLUMN "class" text DEFAULT 'hsc' NOT NULL;--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "subject" text;--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "topic_name" text;--> statement-breakpoint
UPDATE "questions" AS q
SET "subject" = s."name", "topic_name" = c."name"
FROM "chapters" AS c
INNER JOIN "subjects" AS s ON s."id" = c."subject_id"
WHERE q."chapter_id" = c."id";--> statement-breakpoint
ALTER TABLE "questions" ALTER COLUMN "subject" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "questions" ALTER COLUMN "topic_name" SET NOT NULL;--> statement-breakpoint
CREATE INDEX "questions_class_subject_topic_name_index" ON "questions" USING btree ("class","subject","topic_name");--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_class_check" CHECK ("questions"."class" in ('ssc', 'hsc', 'admission'));