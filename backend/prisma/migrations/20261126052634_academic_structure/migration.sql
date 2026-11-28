-- CreateEnum
CREATE TYPE "OperationalCategoryType" AS ENUM ('COURSE', 'EXAM', 'TRAINING', 'ACTIVITY', 'EXPENSE', 'DOCUMENT', 'ENQUIRY_SOURCE', 'LIBRARY_BOOK');

-- CreateTable
CREATE TABLE "OperationalCategory" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "type" "OperationalCategoryType" NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "parentId" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OperationalCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicSession" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "closed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicClass" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicClass_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicSection" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "capacity" INTEGER,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicSection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicSubject" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicSubject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClassSubject" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,

    CONSTRAINT "ClassSubject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicCourse" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "durationDays" INTEGER,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicCourse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CourseSubject" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,

    CONSTRAINT "CourseSubject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CourseBatch" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "capacity" INTEGER,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CourseBatch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OperationalCategory_instituteId_type_active_idx" ON "OperationalCategory"("instituteId", "type", "active");

-- CreateIndex
CREATE UNIQUE INDEX "OperationalCategory_id_instituteId_type_key" ON "OperationalCategory"("id", "instituteId", "type");

-- CreateIndex
CREATE UNIQUE INDEX "OperationalCategory_instituteId_type_code_key" ON "OperationalCategory"("instituteId", "type", "code");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicSession_id_instituteId_key" ON "AcademicSession"("id", "instituteId");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicSession_instituteId_code_key" ON "AcademicSession"("instituteId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicClass_id_instituteId_key" ON "AcademicClass"("id", "instituteId");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicClass_instituteId_sessionId_code_key" ON "AcademicClass"("instituteId", "sessionId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicSection_id_instituteId_key" ON "AcademicSection"("id", "instituteId");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicSection_instituteId_classId_code_key" ON "AcademicSection"("instituteId", "classId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicSubject_id_instituteId_key" ON "AcademicSubject"("id", "instituteId");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicSubject_instituteId_code_key" ON "AcademicSubject"("instituteId", "code");

-- CreateIndex
CREATE INDEX "ClassSubject_instituteId_idx" ON "ClassSubject"("instituteId");

-- CreateIndex
CREATE UNIQUE INDEX "ClassSubject_classId_subjectId_key" ON "ClassSubject"("classId", "subjectId");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicCourse_id_instituteId_key" ON "AcademicCourse"("id", "instituteId");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicCourse_instituteId_code_key" ON "AcademicCourse"("instituteId", "code");

-- CreateIndex
CREATE INDEX "CourseSubject_instituteId_idx" ON "CourseSubject"("instituteId");

-- CreateIndex
CREATE UNIQUE INDEX "CourseSubject_courseId_subjectId_key" ON "CourseSubject"("courseId", "subjectId");

-- CreateIndex
CREATE UNIQUE INDEX "CourseBatch_id_instituteId_key" ON "CourseBatch"("id", "instituteId");

-- CreateIndex
CREATE UNIQUE INDEX "CourseBatch_instituteId_courseId_sessionId_code_key" ON "CourseBatch"("instituteId", "courseId", "sessionId", "code");

-- AddForeignKey
ALTER TABLE "OperationalCategory" ADD CONSTRAINT "OperationalCategory_instituteId_fkey" FOREIGN KEY ("instituteId") REFERENCES "Institute"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationalCategory" ADD CONSTRAINT "OperationalCategory_parentId_instituteId_type_fkey" FOREIGN KEY ("parentId", "instituteId", "type") REFERENCES "OperationalCategory"("id", "instituteId", "type") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicSession" ADD CONSTRAINT "AcademicSession_instituteId_fkey" FOREIGN KEY ("instituteId") REFERENCES "Institute"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicClass" ADD CONSTRAINT "AcademicClass_sessionId_instituteId_fkey" FOREIGN KEY ("sessionId", "instituteId") REFERENCES "AcademicSession"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicSection" ADD CONSTRAINT "AcademicSection_classId_instituteId_fkey" FOREIGN KEY ("classId", "instituteId") REFERENCES "AcademicClass"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicSubject" ADD CONSTRAINT "AcademicSubject_instituteId_fkey" FOREIGN KEY ("instituteId") REFERENCES "Institute"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassSubject" ADD CONSTRAINT "ClassSubject_classId_instituteId_fkey" FOREIGN KEY ("classId", "instituteId") REFERENCES "AcademicClass"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassSubject" ADD CONSTRAINT "ClassSubject_subjectId_instituteId_fkey" FOREIGN KEY ("subjectId", "instituteId") REFERENCES "AcademicSubject"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicCourse" ADD CONSTRAINT "AcademicCourse_instituteId_fkey" FOREIGN KEY ("instituteId") REFERENCES "Institute"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourseSubject" ADD CONSTRAINT "CourseSubject_courseId_instituteId_fkey" FOREIGN KEY ("courseId", "instituteId") REFERENCES "AcademicCourse"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourseSubject" ADD CONSTRAINT "CourseSubject_subjectId_instituteId_fkey" FOREIGN KEY ("subjectId", "instituteId") REFERENCES "AcademicSubject"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourseBatch" ADD CONSTRAINT "CourseBatch_courseId_instituteId_fkey" FOREIGN KEY ("courseId", "instituteId") REFERENCES "AcademicCourse"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourseBatch" ADD CONSTRAINT "CourseBatch_sessionId_instituteId_fkey" FOREIGN KEY ("sessionId", "instituteId") REFERENCES "AcademicSession"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;
