BEGIN;
ALTER TABLE "ScheduledLesson" ADD COLUMN "collegeSemesterId" TEXT;
ALTER TABLE "AcademicWork" ADD COLUMN "collegeSemesterId" TEXT;
ALTER TABLE "ScheduledLesson" DROP CONSTRAINT "ScheduledLesson_one_group";
-- The old unnamed group constraint has a PostgreSQL-generated name; find it by expression.
DO $$ DECLARE c record; n integer := 0; BEGIN
 FOR c IN SELECT conname FROM pg_constraint WHERE conrelid='"AcademicWork"'::regclass AND contype='c' AND pg_get_constraintdef(oid) LIKE '%sectionId%' AND pg_get_constraintdef(oid) LIKE '%batchId%' LOOP
 EXECUTE format('ALTER TABLE "AcademicWork" DROP CONSTRAINT %I',c.conname); n := n+1;
 END LOOP;
 IF n <> 1 THEN RAISE EXCEPTION 'Expected exactly one existing AcademicWork group constraint'; END IF;
END $$;
ALTER TABLE "ScheduledLesson" ADD CONSTRAINT "ScheduledLesson_one_group" CHECK (num_nonnulls("sectionId","batchId","collegeSemesterId")=1);
ALTER TABLE "AcademicWork" ADD CONSTRAINT "AcademicWork_one_group" CHECK (num_nonnulls("sectionId","batchId","collegeSemesterId")=1);
ALTER TABLE "ScheduledLesson" ADD CONSTRAINT "ScheduledLesson_collegeSemesterId_instituteId_fkey" FOREIGN KEY ("collegeSemesterId","instituteId") REFERENCES "CollegeSemester"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AcademicWork" ADD CONSTRAINT "AcademicWork_collegeSemesterId_instituteId_fkey" FOREIGN KEY ("collegeSemesterId","instituteId") REFERENCES "CollegeSemester"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "LibraryTitle" ADD COLUMN "mediaKey" TEXT, ADD COLUMN "digitalKey" TEXT, ADD COLUMN "digitalPublished" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "LibraryTitle" ADD CONSTRAINT "LibraryTitle_digital_publish" CHECK (NOT "digitalPublished" OR "digitalKey" IS NOT NULL);
ALTER TABLE "StudentEnrollment" ALTER COLUMN "applicationId" DROP NOT NULL, ADD COLUMN "previousEnrollmentId" TEXT;
ALTER TABLE "StudentEnrollment" ADD CONSTRAINT "StudentEnrollment_admission_or_promotion" CHECK (num_nonnulls("applicationId","previousEnrollmentId")=1);
ALTER TABLE "StudentEnrollment" ADD CONSTRAINT "StudentEnrollment_previousEnrollmentId_instituteId_fkey" FOREIGN KEY ("previousEnrollmentId","instituteId") REFERENCES "StudentEnrollment"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE UNIQUE INDEX "StudentEnrollment_previousEnrollmentId_instituteId_key" ON "StudentEnrollment"("previousEnrollmentId","instituteId");
ALTER TABLE "AcademicCompletionRecord" DROP CONSTRAINT "AcademicCompletionRecord_kind_check";
ALTER TABLE "AcademicCompletionRecord" ADD CONSTRAINT "AcademicCompletionRecord_kind_check" CHECK ("kind" IN ('COLLEGE_TRANSCRIPT','SCHOOL_REPORT','COACHING_COMPLETION','COLLEGE_PROGRESSION','COLLEGE_REVISION','SCHOOL_PROMOTION'));
COMMIT;
