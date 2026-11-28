-- Add college semester assignments without modifying existing reviewer records.
BEGIN;
ALTER TABLE "AttendanceReviewer" ADD COLUMN "collegeSemesterId" TEXT;
ALTER TABLE "AttendanceReviewer" DROP CONSTRAINT "AttendanceReviewer_one_group";
ALTER TABLE "AttendanceReviewer" ADD CONSTRAINT "AttendanceReviewer_one_group" CHECK (num_nonnulls("sectionId", "batchId", "collegeSemesterId") = 1);
ALTER TABLE "AttendanceReviewer" ADD CONSTRAINT "AttendanceReviewer_collegeSemesterId_instituteId_fkey" FOREIGN KEY ("collegeSemesterId", "instituteId") REFERENCES "CollegeSemester"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE UNIQUE INDEX "AttendanceReviewer_semester_unique" ON "AttendanceReviewer"("instituteId", "employeeId", "collegeSemesterId");
COMMIT;
