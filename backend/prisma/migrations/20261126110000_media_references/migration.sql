-- Add nullable private media references; preserve all existing records.
ALTER TABLE "Institute" ADD COLUMN "mediaKey" TEXT;
ALTER TABLE "Employee" ADD COLUMN "mediaKey" TEXT;
ALTER TABLE "AcademicCourse" ADD COLUMN "mediaKey" TEXT;
ALTER TABLE "StudentEnrollment" ADD COLUMN "mediaKey" TEXT;
