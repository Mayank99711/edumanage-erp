-- Additive migration: retain all existing school and coaching records.
ALTER TABLE "AdmissionApplication" ADD COLUMN "collegeSemesterId" TEXT;
ALTER TABLE "StudentEnrollment" ADD COLUMN "collegeSemesterId" TEXT;
ALTER TABLE "AdmissionApplication" ADD CONSTRAINT "AdmissionApplication_collegeSemesterId_instituteId_fkey" FOREIGN KEY ("collegeSemesterId", "instituteId") REFERENCES "CollegeSemester"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StudentEnrollment" ADD CONSTRAINT "StudentEnrollment_collegeSemesterId_instituteId_fkey" FOREIGN KEY ("collegeSemesterId", "instituteId") REFERENCES "CollegeSemester"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AdmissionApplication" ADD CONSTRAINT "AdmissionApplication_college_exclusive" CHECK ("collegeSemesterId" IS NULL OR ("classId" IS NULL AND "courseId" IS NULL));
ALTER TABLE "StudentEnrollment" ADD CONSTRAINT "StudentEnrollment_college_exclusive" CHECK ("collegeSemesterId" IS NULL OR ("classId" IS NULL AND "sectionId" IS NULL AND "courseId" IS NULL AND "batchId" IS NULL));
