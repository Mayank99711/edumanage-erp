BEGIN;
ALTER TABLE "FeePayment" DROP CONSTRAINT "FeePayment_method_check";
ALTER TABLE "FeePayment" ADD CONSTRAINT "FeePayment_method_check" CHECK ("method" IN ('CASH','UPI','BANK_TRANSFER','CARD','CHEQUE','RAZORPAY_TEST'));
CREATE TABLE "FeeOnlineOrder" (
 "id" TEXT PRIMARY KEY, "instituteId" TEXT NOT NULL, "chargeId" TEXT NOT NULL,
 "actorId" TEXT NOT NULL, "amountPaise" INTEGER NOT NULL CHECK ("amountPaise" BETWEEN 100 AND 1000000000),
 "state" TEXT NOT NULL DEFAULT 'CREATING' CHECK ("state" IN ('CREATING','OPEN','RECORDED')),
 "receipt" TEXT NOT NULL UNIQUE, "gatewayOrderId" TEXT UNIQUE, "gatewayPaymentId" TEXT UNIQUE,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE("chargeId","instituteId"),
 FOREIGN KEY ("chargeId","instituteId") REFERENCES "FeeCharge"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "FeeOnlineOrder_instituteId_state_idx" ON "FeeOnlineOrder"("instituteId","state");
COMMIT;
