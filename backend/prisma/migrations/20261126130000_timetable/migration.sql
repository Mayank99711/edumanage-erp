BEGIN;
CREATE TABLE "ScheduledLesson" (
 "id" TEXT PRIMARY KEY, "instituteId" TEXT NOT NULL, "sectionId" TEXT, "batchId" TEXT,
 "employeeId" TEXT NOT NULL, "subjectId" TEXT NOT NULL, "day" DATE NOT NULL,
 "startMinute" INTEGER NOT NULL, "endMinute" INTEGER NOT NULL, "room" TEXT, "roomKey" TEXT,
 "cancelled" BOOLEAN NOT NULL DEFAULT false, "version" INTEGER NOT NULL DEFAULT 1,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "ScheduledLesson_one_group" CHECK (("sectionId" IS NOT NULL) <> ("batchId" IS NOT NULL)),
 CONSTRAINT "ScheduledLesson_valid_time" CHECK ("startMinute" >= 0 AND "endMinute" <= 1440 AND "startMinute" < "endMinute"),
 CONSTRAINT "ScheduledLesson_sectionId_instituteId_fkey" FOREIGN KEY ("sectionId","instituteId") REFERENCES "AcademicSection"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "ScheduledLesson_batchId_instituteId_fkey" FOREIGN KEY ("batchId","instituteId") REFERENCES "CourseBatch"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "ScheduledLesson_employeeId_instituteId_fkey" FOREIGN KEY ("employeeId","instituteId") REFERENCES "Employee"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "ScheduledLesson_subjectId_instituteId_fkey" FOREIGN KEY ("subjectId","instituteId") REFERENCES "AcademicSubject"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "ScheduledLesson_instituteId_day_cancelled_idx" ON "ScheduledLesson"("instituteId","day","cancelled");
COMMIT;
