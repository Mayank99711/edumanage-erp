ALTER TABLE "AcademicWork" ADD COLUMN "questions" JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE "AcademicWork" ADD CONSTRAINT "AcademicWork_questions_array" CHECK (jsonb_typeof("questions") = 'array');
