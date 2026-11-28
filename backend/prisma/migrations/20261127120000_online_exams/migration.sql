ALTER TABLE "AcademicWork" ADD COLUMN "examMode" TEXT NOT NULL DEFAULT 'OFFLINE', ADD COLUMN "durationMinutes" INTEGER, ADD COLUMN "passingMarks" INTEGER;
ALTER TABLE "AcademicResult" ADD COLUMN "startedAt" TIMESTAMP(3), ADD COLUMN "onlineAnswers" JSONB, ADD COLUMN "objectiveScore" INTEGER;
ALTER TABLE "AcademicWork" ADD CONSTRAINT "AcademicWork_online_config" CHECK (("examMode" = 'OFFLINE' AND "durationMinutes" IS NULL) OR ("examMode" = 'ONLINE' AND "kind" = 'EXAM' AND "durationMinutes" IS NOT NULL AND "durationMinutes" BETWEEN 1 AND 240 AND "passingMarks" IS NOT NULL));
ALTER TABLE "AcademicWork" ADD CONSTRAINT "AcademicWork_passing_marks" CHECK ("passingMarks" IS NULL OR "passingMarks" BETWEEN 0 AND "maxMarks");
