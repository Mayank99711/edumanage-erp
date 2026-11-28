-- CreateTable
CREATE TABLE "Employee" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "membershipId" TEXT NOT NULL,
    "branchId" TEXT,
    "employeeCode" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "phone" TEXT,
    "joiningDate" TIMESTAMP(3) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Employee_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Employee_instituteId_active_idx" ON "Employee"("instituteId", "active");

-- CreateIndex
CREATE UNIQUE INDEX "Employee_membershipId_instituteId_key" ON "Employee"("membershipId", "instituteId");

-- CreateIndex
CREATE UNIQUE INDEX "Employee_instituteId_employeeCode_key" ON "Employee"("instituteId", "employeeCode");

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_membershipId_instituteId_fkey" FOREIGN KEY ("membershipId", "instituteId") REFERENCES "TenantMembership"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_branchId_instituteId_fkey" FOREIGN KEY ("branchId", "instituteId") REFERENCES "Branch"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;
