-- Teams that existed before HR approval (#153) were already on the registration forms: keep them there.
UPDATE "teams" SET "approved_at" = "created_at" WHERE "approved_at" IS NULL;
