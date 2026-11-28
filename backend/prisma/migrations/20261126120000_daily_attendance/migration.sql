BEGIN;
CREATE TYPE "DailyAttendanceStatus" AS ENUM ('PRESENT', 'ABSENT', 'LATE', 'EXCUSED');
CREATE TABLE "StudentAttendance" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "status" "DailyAttendanceStatus" NOT NULL,
    "remarks" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "StudentAttendance_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "StudentAttendance_instituteId_enrollmentId_day_key" ON "StudentAttendance"("instituteId", "enrollmentId", "day");
CREATE INDEX "StudentAttendance_instituteId_day_idx" ON "StudentAttendance"("instituteId", "day");
ALTER TABLE "StudentAttendance" ADD CONSTRAINT "StudentAttendance_enrollmentId_instituteId_fkey" FOREIGN KEY ("enrollmentId", "instituteId") REFERENCES "StudentEnrollment"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TABLE "EmployeeAttendance" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "status" "DailyAttendanceStatus" NOT NULL,
    "remarks" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "EmployeeAttendance_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "EmployeeAttendance_instituteId_employeeId_day_key" ON "EmployeeAttendance"("instituteId", "employeeId", "day");
CREATE INDEX "EmployeeAttendance_instituteId_day_idx" ON "EmployeeAttendance"("instituteId", "day");
ALTER TABLE "EmployeeAttendance" ADD CONSTRAINT "EmployeeAttendance_employeeId_instituteId_fkey" FOREIGN KEY ("employeeId", "instituteId") REFERENCES "Employee"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;
COMMIT;
