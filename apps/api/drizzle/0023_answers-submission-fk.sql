-- FKs inside the submission module live in custom SQL: a table file cannot import another
-- table's symbol across files (drizzle-kit loads a table file alone). Answers belong to their
-- submission, so they go with it; answers_submission_id_idx (0022) already indexes the column.
ALTER TABLE "answers" ADD CONSTRAINT "answers_submission_id_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "submissions"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
