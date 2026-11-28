CREATE TABLE "AcademicCompletionRecord" (
 "id" TEXT NOT NULL, "instituteId" TEXT NOT NULL, "enrollmentId" TEXT NOT NULL,
 "kind" TEXT NOT NULL, "periodKey" TEXT NOT NULL, "snapshot" JSONB NOT NULL,
 "issuedBy" TEXT NOT NULL, "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "AcademicCompletionRecord_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "AcademicCompletionRecord_kind_check" CHECK ("kind" IN ('COLLEGE_TRANSCRIPT','SCHOOL_REPORT','COACHING_COMPLETION','COLLEGE_PROGRESSION'))
);
CREATE UNIQUE INDEX "AcademicCompletionRecord_period_key" ON "AcademicCompletionRecord"("instituteId","enrollmentId","kind","periodKey");
CREATE INDEX "AcademicCompletionRecord_enrollment_issued_idx" ON "AcademicCompletionRecord"("instituteId","enrollmentId","issuedAt");
ALTER TABLE "AcademicCompletionRecord" ADD CONSTRAINT "AcademicCompletionRecord_enrollmentId_instituteId_fkey" FOREIGN KEY ("enrollmentId","instituteId") REFERENCES "StudentEnrollment"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "LibraryTitle" ADD COLUMN "categoryId" TEXT, ADD COLUMN "categoryType" "OperationalCategoryType" NOT NULL DEFAULT 'LIBRARY_BOOK', ADD COLUMN "isbn" TEXT, ADD COLUMN "publisher" TEXT, ADD COLUMN "edition" TEXT, ADD COLUMN "language" TEXT, ADD COLUMN "shelf" TEXT, ADD COLUMN "description" TEXT;
ALTER TABLE "LibraryTitle" ADD CONSTRAINT "LibraryTitle_categoryType_check" CHECK ("categoryType" = 'LIBRARY_BOOK');
ALTER TABLE "LibraryTitle" ADD CONSTRAINT "LibraryTitle_categoryId_instituteId_categoryType_fkey" FOREIGN KEY ("categoryId","instituteId","categoryType") REFERENCES "OperationalCategory"("id","instituteId","type") ON DELETE RESTRICT ON UPDATE CASCADE;
