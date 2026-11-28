BEGIN;
CREATE TABLE "FeeStructure" (
 "id" TEXT PRIMARY KEY, "instituteId" TEXT NOT NULL REFERENCES "Institute"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "name" TEXT NOT NULL, "amountPaise" INTEGER NOT NULL CHECK ("amountPaise" BETWEEN 1 AND 1000000000),
 "active" BOOLEAN NOT NULL DEFAULT true, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE("id","instituteId"), UNIQUE("instituteId","name")
);
CREATE TABLE "FeeCharge" (
 "id" TEXT PRIMARY KEY, "instituteId" TEXT NOT NULL, "enrollmentId" TEXT NOT NULL, "structureId" TEXT NOT NULL,
 "title" TEXT NOT NULL, "installment" INTEGER NOT NULL CHECK ("installment" BETWEEN 1 AND 36),
 "amountPaise" INTEGER NOT NULL CHECK ("amountPaise" BETWEEN 1 AND 1000000000),
 "discountPaise" INTEGER NOT NULL DEFAULT 0 CHECK ("discountPaise" >= 0 AND "discountPaise" <= "amountPaise"),
 "dueDate" DATE NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE("id","instituteId"), UNIQUE("enrollmentId","structureId","installment"),
 FOREIGN KEY ("enrollmentId","instituteId") REFERENCES "StudentEnrollment"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
 FOREIGN KEY ("structureId","instituteId") REFERENCES "FeeStructure"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "FeeCharge_instituteId_dueDate_idx" ON "FeeCharge"("instituteId","dueDate");
CREATE TABLE "FeePayment" (
 "id" TEXT PRIMARY KEY, "instituteId" TEXT NOT NULL, "chargeId" TEXT NOT NULL, "receiptNo" TEXT NOT NULL, "requestKey" TEXT NOT NULL,
 "amountPaise" INTEGER NOT NULL CHECK ("amountPaise" BETWEEN 1 AND 1000000000),
 "method" TEXT NOT NULL CHECK ("method" IN ('CASH','UPI','BANK_TRANSFER','CARD','CHEQUE')),
 "reference" TEXT, "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE("instituteId","receiptNo"), UNIQUE("instituteId","requestKey"),
 FOREIGN KEY ("chargeId","instituteId") REFERENCES "FeeCharge"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "FeePayment_chargeId_instituteId_idx" ON "FeePayment"("chargeId","instituteId");
COMMIT;
