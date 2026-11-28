BEGIN;
CREATE TYPE "AttendanceCheckinStatus" AS ENUM ('PENDING','APPROVED','REJECTED');
CREATE TABLE "AttendanceCheckin" (
 "id" TEXT NOT NULL PRIMARY KEY,
 "instituteId" TEXT NOT NULL,
 "enrollmentId" TEXT NOT NULL,
 "day" DATE NOT NULL,
 "state" "AttendanceCheckinStatus" NOT NULL DEFAULT 'PENDING',
 "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "reviewedAt" TIMESTAMP(3), "reviewedBy" TEXT, "reviewRemarks" TEXT,
 CONSTRAINT "AttendanceCheckin_enrollmentId_instituteId_fkey" FOREIGN KEY ("enrollmentId","instituteId") REFERENCES "StudentEnrollment"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "AttendanceCheckin_instituteId_enrollmentId_day_key" ON "AttendanceCheckin"("instituteId","enrollmentId","day");
CREATE INDEX "AttendanceCheckin_instituteId_state_day_idx" ON "AttendanceCheckin"("instituteId","state","day");
CREATE TABLE "AttendanceReviewer" (
 "id" TEXT NOT NULL PRIMARY KEY,
 "instituteId" TEXT NOT NULL, "employeeId" TEXT NOT NULL, "sectionId" TEXT, "batchId" TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "AttendanceReviewer_one_group" CHECK (("sectionId" IS NOT NULL) <> ("batchId" IS NOT NULL)),
 CONSTRAINT "AttendanceReviewer_employeeId_instituteId_fkey" FOREIGN KEY ("employeeId","instituteId") REFERENCES "Employee"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "AttendanceReviewer_sectionId_instituteId_fkey" FOREIGN KEY ("sectionId","instituteId") REFERENCES "AcademicSection"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "AttendanceReviewer_batchId_instituteId_fkey" FOREIGN KEY ("batchId","instituteId") REFERENCES "CourseBatch"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "AttendanceReviewer_instituteId_employeeId_sectionId_key" ON "AttendanceReviewer"("instituteId","employeeId","sectionId");
CREATE UNIQUE INDEX "AttendanceReviewer_instituteId_employeeId_batchId_key" ON "AttendanceReviewer"("instituteId","employeeId","batchId");
CREATE INDEX "AttendanceReviewer_instituteId_employeeId_idx" ON "AttendanceReviewer"("instituteId","employeeId");
COMMIT;
