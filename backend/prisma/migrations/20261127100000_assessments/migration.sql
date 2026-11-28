BEGIN;
CREATE TYPE "AcademicWorkKind" AS ENUM ('EXAM','ASSIGNMENT');
CREATE TABLE "AcademicWork" (
 "id" TEXT PRIMARY KEY, "instituteId" TEXT NOT NULL, "kind" "AcademicWorkKind" NOT NULL,
 "title" TEXT NOT NULL, "instructions" TEXT NOT NULL, "sectionId" TEXT, "batchId" TEXT,
 "employeeId" TEXT NOT NULL, "subjectId" TEXT NOT NULL, "dueAt" TIMESTAMP(3) NOT NULL,
 "maxMarks" INTEGER NOT NULL CHECK ("maxMarks" BETWEEN 1 AND 10000),
 "published" BOOLEAN NOT NULL DEFAULT false, "resultsPublished" BOOLEAN NOT NULL DEFAULT false,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CHECK (("sectionId" IS NOT NULL) <> ("batchId" IS NOT NULL)), CHECK (NOT "resultsPublished" OR "published"),
 FOREIGN KEY ("sectionId","instituteId") REFERENCES "AcademicSection"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
 FOREIGN KEY ("batchId","instituteId") REFERENCES "CourseBatch"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
 FOREIGN KEY ("employeeId","instituteId") REFERENCES "Employee"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
 FOREIGN KEY ("subjectId","instituteId") REFERENCES "AcademicSubject"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "AcademicWork_id_instituteId_key" ON "AcademicWork"("id","instituteId");
CREATE INDEX "AcademicWork_instituteId_kind_dueAt_idx" ON "AcademicWork"("instituteId","kind","dueAt");
CREATE TABLE "AcademicResult" (
 "id" TEXT PRIMARY KEY, "instituteId" TEXT NOT NULL, "workId" TEXT NOT NULL, "enrollmentId" TEXT NOT NULL,
 "submission" TEXT, "submittedAt" TIMESTAMP(3), "score" INTEGER CHECK ("score">=0), "feedback" TEXT,
 "gradedAt" TIMESTAMP(3), "updatedAt" TIMESTAMP(3) NOT NULL,
 FOREIGN KEY ("workId","instituteId") REFERENCES "AcademicWork"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
 FOREIGN KEY ("enrollmentId","instituteId") REFERENCES "StudentEnrollment"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "AcademicResult_workId_enrollmentId_instituteId_key" ON "AcademicResult"("workId","enrollmentId","instituteId");
CREATE INDEX "AcademicResult_instituteId_enrollmentId_idx" ON "AcademicResult"("instituteId","enrollmentId");
COMMIT;
