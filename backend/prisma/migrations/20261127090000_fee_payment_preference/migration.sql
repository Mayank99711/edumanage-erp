BEGIN;
CREATE TABLE "FeePaymentPreference" (
 "id" TEXT PRIMARY KEY, "instituteId" TEXT NOT NULL, "chargeId" TEXT NOT NULL,
 "method" TEXT NOT NULL CHECK ("method" IN ('ONLINE','CASH','UPI','CHEQUE','BANK_TRANSFER')),
 "status" TEXT NOT NULL DEFAULT 'REQUESTED' CHECK ("status" IN ('REQUESTED','ACKNOWLEDGED','DECLINED')),
 "requestedBy" TEXT NOT NULL, "requesterRole" TEXT NOT NULL CHECK ("requesterRole" IN ('STUDENT','PARENT')),
 "reviewedBy" TEXT, "reviewNote" TEXT, "version" INTEGER NOT NULL DEFAULT 1 CHECK ("version" > 0),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 UNIQUE ("chargeId","instituteId"),
 FOREIGN KEY ("chargeId","instituteId") REFERENCES "FeeCharge"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "FeePaymentPreference_instituteId_status_updatedAt_idx" ON "FeePaymentPreference"("instituteId","status","updatedAt");
COMMIT;
