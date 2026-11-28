-- Additive private admission attachments; no existing records modified.
BEGIN;
CREATE TABLE "AdmissionDocument" (
  "id" TEXT NOT NULL, "applicationId" TEXT NOT NULL, "instituteId" TEXT NOT NULL,
  "category" TEXT NOT NULL, "storageKey" TEXT NOT NULL, "format" TEXT NOT NULL,
  "uploadedBy" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "removedAt" TIMESTAMP(3),
  CONSTRAINT "AdmissionDocument_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AdmissionDocument_applicationId_instituteId_fkey" FOREIGN KEY ("applicationId", "instituteId") REFERENCES "AdmissionApplication"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "AdmissionDocument_instituteId_applicationId_removedAt_idx" ON "AdmissionDocument"("instituteId", "applicationId", "removedAt");
COMMIT;
