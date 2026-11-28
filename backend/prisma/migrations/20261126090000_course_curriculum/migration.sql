-- Additive only: existing courses remain unclassified until assigned.
ALTER TABLE "AcademicCourse" ADD COLUMN "categoryId" TEXT,
  ADD COLUMN "categoryType" "OperationalCategoryType" NOT NULL DEFAULT 'COURSE';
ALTER TABLE "AcademicCourse" ADD CONSTRAINT "AcademicCourse_categoryType_check" CHECK ("categoryType" = 'COURSE');
ALTER TABLE "AcademicCourse" ADD CONSTRAINT "AcademicCourse_categoryId_instituteId_categoryType_fkey" FOREIGN KEY ("categoryId", "instituteId", "categoryType") REFERENCES "OperationalCategory"("id", "instituteId", "type") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE UNIQUE INDEX "Employee_id_instituteId_key" ON "Employee"("id", "instituteId");
CREATE TABLE "CourseInstructor" (
  "id" TEXT PRIMARY KEY, "instituteId" TEXT NOT NULL, "courseId" TEXT NOT NULL, "employeeId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CourseInstructor_courseId_instituteId_fkey" FOREIGN KEY ("courseId", "instituteId") REFERENCES "AcademicCourse"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "CourseInstructor_employeeId_instituteId_fkey" FOREIGN KEY ("employeeId", "instituteId") REFERENCES "Employee"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "CourseInstructor_courseId_employeeId_key" ON "CourseInstructor"("courseId", "employeeId");
CREATE INDEX "CourseInstructor_instituteId_employeeId_idx" ON "CourseInstructor"("instituteId", "employeeId");
CREATE TABLE "CurriculumModule" (
  "id" TEXT PRIMARY KEY, "instituteId" TEXT NOT NULL, "courseId" TEXT NOT NULL, "title" TEXT NOT NULL,
  "description" TEXT, "position" INTEGER NOT NULL DEFAULT 1, "active" BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CurriculumModule_courseId_instituteId_fkey" FOREIGN KEY ("courseId", "instituteId") REFERENCES "AcademicCourse"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "CurriculumModule_id_instituteId_key" ON "CurriculumModule"("id", "instituteId");
CREATE INDEX "CurriculumModule_instituteId_courseId_active_idx" ON "CurriculumModule"("instituteId", "courseId", "active");
CREATE TYPE "LearningMaterialType" AS ENUM ('TEXT', 'LINK', 'PDF', 'VIDEO');
CREATE TABLE "LearningMaterial" (
  "id" TEXT PRIMARY KEY, "instituteId" TEXT NOT NULL, "moduleId" TEXT NOT NULL, "title" TEXT NOT NULL,
  "description" TEXT, "type" "LearningMaterialType" NOT NULL, "textContent" TEXT, "externalUrl" TEXT,
  "fileKey" TEXT, "fileSize" INTEGER, "position" INTEGER NOT NULL DEFAULT 1,
  "published" BOOLEAN NOT NULL DEFAULT FALSE, "active" BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "LearningMaterial_moduleId_instituteId_fkey" FOREIGN KEY ("moduleId", "instituteId") REFERENCES "CurriculumModule"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "LearningMaterial_fileKey_key" ON "LearningMaterial"("fileKey");
CREATE INDEX "LearningMaterial_instituteId_moduleId_active_published_idx" ON "LearningMaterial"("instituteId", "moduleId", "active", "published");
