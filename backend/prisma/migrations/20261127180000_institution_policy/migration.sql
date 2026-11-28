ALTER TABLE "Institute" ADD COLUMN "academicMode" TEXT NOT NULL DEFAULT 'LEGACY', ADD COLUMN "moduleAccessMode" TEXT NOT NULL DEFAULT 'UNRESTRICTED', ADD COLUMN "policyVersion" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "SaaSPlan" ADD COLUMN "moduleKeys" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "InstituteSubscription" ADD COLUMN "moduleKeys" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
CREATE TABLE "CollegeSemesterSubject" (
 "id" TEXT NOT NULL, "instituteId" TEXT NOT NULL, "semesterId" TEXT NOT NULL, "subjectId" TEXT NOT NULL, "credits" INTEGER NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "CollegeSemesterSubject_pkey" PRIMARY KEY ("id"), CONSTRAINT "CollegeSemesterSubject_credits_check" CHECK ("credits" BETWEEN 1 AND 30)
);
CREATE UNIQUE INDEX "CollegeSemesterSubject_instituteId_semesterId_subjectId_key" ON "CollegeSemesterSubject"("instituteId","semesterId","subjectId");
CREATE INDEX "CollegeSemesterSubject_instituteId_createdAt_idx" ON "CollegeSemesterSubject"("instituteId","createdAt");
ALTER TABLE "CollegeSemesterSubject" ADD CONSTRAINT "CollegeSemesterSubject_instituteId_fkey" FOREIGN KEY ("instituteId") REFERENCES "Institute"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CollegeSemesterSubject" ADD CONSTRAINT "CollegeSemesterSubject_semesterId_instituteId_fkey" FOREIGN KEY ("semesterId","instituteId") REFERENCES "CollegeSemester"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CollegeSemesterSubject" ADD CONSTRAINT "CollegeSemesterSubject_subjectId_instituteId_fkey" FOREIGN KEY ("subjectId","instituteId") REFERENCES "AcademicSubject"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;
