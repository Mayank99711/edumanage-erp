BEGIN;
ALTER TABLE "FeePaymentPreference" DROP CONSTRAINT "FeePaymentPreference_status_check";
ALTER TABLE "FeePaymentPreference" ADD CONSTRAINT "FeePaymentPreference_status_check" CHECK ("status" IN ('REQUESTED','ACKNOWLEDGED','DECLINED','READY_FOR_PAYMENT'));
UPDATE "FeePaymentPreference" SET "status"='READY_FOR_PAYMENT', "version"="version"+1, "updatedAt"=CURRENT_TIMESTAMP WHERE "method"='ONLINE' AND "status" IN ('REQUESTED','ACKNOWLEDGED');
COMMIT;
