-- Optional application-only guardian contact; existing applications retain NULL.
BEGIN;
ALTER TABLE "AdmissionApplication" ADD COLUMN "guardianName" TEXT, ADD COLUMN "guardianRelationship" TEXT, ADD COLUMN "guardianPhone" TEXT, ADD COLUMN "guardianEmail" TEXT;
COMMIT;
