-- Additive only. Existing operational rows and migrations remain untouched.
BEGIN;
CREATE TABLE "PortalNotificationRead" (
  "userId" TEXT NOT NULL,
  "scope" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "readAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PortalNotificationRead_pkey" PRIMARY KEY ("userId", "scope", "key"),
  CONSTRAINT "PortalNotificationRead_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "PortalNotificationRead_userId_scope_readAt_idx" ON "PortalNotificationRead"("userId", "scope", "readAt");
-- Capture future state updates for tables that previously lacked an update timestamp.
-- Existing rows are initialized to migration time; this is not a fabricated historical event time.
ALTER TABLE "StaffLeave" ADD COLUMN "notificationUpdatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "HierarchyApplication" ADD COLUMN "notificationUpdatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "HierarchyActivity" ADD COLUMN "notificationUpdatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "HierarchyMembership" ADD COLUMN "notificationUpdatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
COMMIT;
