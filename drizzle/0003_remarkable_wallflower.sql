CREATE INDEX "attendance_student_id_status_index" ON "attendance" USING btree ("student_id","status");--> statement-breakpoint
CREATE INDEX "enrollments_student_id_status_index" ON "enrollments" USING btree ("student_id","status");--> statement-breakpoint
CREATE INDEX "exam_batches_batch_id_exam_id_index" ON "exam_batches" USING btree ("batch_id","exam_id");--> statement-breakpoint
CREATE INDEX "lesson_progress_student_id_lesson_id_index" ON "lesson_progress" USING btree ("student_id","lesson_id");