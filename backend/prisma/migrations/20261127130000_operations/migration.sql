CREATE TABLE "LibraryTitle" (
  "id" TEXT NOT NULL,
  "instituteId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "author" TEXT NOT NULL,
  "catalogCode" TEXT NOT NULL,
  "copies" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  UNIQUE ("id", "instituteId"),
  FOREIGN KEY ("instituteId") REFERENCES "Institute" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  UNIQUE ("instituteId", "catalogCode"),
  CHECK ("copies" BETWEEN 1 AND 10000)
);
CREATE INDEX "LibraryTitle_instituteId_createdAt_idx" ON "LibraryTitle" ("instituteId", "createdAt");

CREATE TABLE "LibraryLoan" (
  "id" TEXT NOT NULL,
  "instituteId" TEXT NOT NULL,
  "titleId" TEXT NOT NULL,
  "enrollmentId" TEXT NOT NULL,
  "dueOn" TIMESTAMP(3) NOT NULL,
  "returnedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  UNIQUE ("id", "instituteId"),
  FOREIGN KEY ("instituteId") REFERENCES "Institute" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  FOREIGN KEY ("titleId", "instituteId") REFERENCES "LibraryTitle" ("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
  FOREIGN KEY ("enrollmentId", "instituteId") REFERENCES "StudentEnrollment" ("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "LibraryLoan_instituteId_createdAt_idx" ON "LibraryLoan" ("instituteId", "createdAt");

CREATE TABLE "StaffLeave" (
  "id" TEXT NOT NULL,
  "instituteId" TEXT NOT NULL,
  "employeeId" TEXT NOT NULL,
  "startOn" TIMESTAMP(3) NOT NULL,
  "endOn" TIMESTAMP(3) NOT NULL,
  "reason" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "reviewNote" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  UNIQUE ("id", "instituteId"),
  FOREIGN KEY ("instituteId") REFERENCES "Institute" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  FOREIGN KEY ("employeeId", "instituteId") REFERENCES "Employee" ("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
  CHECK ("endOn" >= "startOn"),
  CHECK ("status" IN ('PENDING','APPROVED','REJECTED'))
);
CREATE INDEX "StaffLeave_instituteId_createdAt_idx" ON "StaffLeave" ("instituteId", "createdAt");

CREATE TABLE "SalaryPlan" (
  "id" TEXT NOT NULL,
  "instituteId" TEXT NOT NULL,
  "employeeId" TEXT NOT NULL,
  "basePaise" INTEGER NOT NULL,
  "allowancePaise" INTEGER NOT NULL,
  "deductionPaise" INTEGER NOT NULL,
  "effectiveMonth" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  UNIQUE ("id", "instituteId"),
  FOREIGN KEY ("instituteId") REFERENCES "Institute" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  FOREIGN KEY ("employeeId", "instituteId") REFERENCES "Employee" ("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
  UNIQUE ("instituteId", "employeeId", "effectiveMonth"),
  CHECK ("basePaise" > 0),
  CHECK ("allowancePaise" >= 0),
  CHECK ("deductionPaise" >= 0),
  CHECK ("basePaise" + "allowancePaise" >= "deductionPaise")
);
CREATE INDEX "SalaryPlan_instituteId_createdAt_idx" ON "SalaryPlan" ("instituteId", "createdAt");

CREATE TABLE "PayrollRecord" (
  "id" TEXT NOT NULL,
  "instituteId" TEXT NOT NULL,
  "employeeId" TEXT NOT NULL,
  "planId" TEXT NOT NULL,
  "month" TEXT NOT NULL,
  "grossPaise" INTEGER NOT NULL,
  "deductionPaise" INTEGER NOT NULL,
  "netPaise" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "paymentReference" TEXT,
  "paidAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  UNIQUE ("id", "instituteId"),
  FOREIGN KEY ("instituteId") REFERENCES "Institute" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  FOREIGN KEY ("employeeId", "instituteId") REFERENCES "Employee" ("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
  FOREIGN KEY ("planId", "instituteId") REFERENCES "SalaryPlan" ("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
  UNIQUE ("instituteId", "employeeId", "month"),
  CHECK ("netPaise" = "grossPaise" - "deductionPaise"),
  CHECK ("netPaise" >= 0),
  CHECK ("status" IN ('DRAFT','APPROVED','PAID'))
);
CREATE INDEX "PayrollRecord_instituteId_createdAt_idx" ON "PayrollRecord" ("instituteId", "createdAt");

CREATE TABLE "ExpenseRecord" (
  "id" TEXT NOT NULL,
  "instituteId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "amountPaise" INTEGER NOT NULL,
  "expenseOn" TIMESTAMP(3) NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "reference" TEXT,
  "reviewNote" TEXT,
  "paidAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  UNIQUE ("id", "instituteId"),
  FOREIGN KEY ("instituteId") REFERENCES "Institute" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CHECK ("amountPaise" > 0),
  CHECK ("status" IN ('PENDING','APPROVED','REJECTED','PAID'))
);
CREATE INDEX "ExpenseRecord_instituteId_createdAt_idx" ON "ExpenseRecord" ("instituteId", "createdAt");

CREATE TABLE "InstituteNotice" (
  "id" TEXT NOT NULL,
  "instituteId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "audience" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "publishedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  UNIQUE ("id", "instituteId"),
  FOREIGN KEY ("instituteId") REFERENCES "Institute" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CHECK ("audience" IN ('ALL','STUDENTS','PARENTS','STAFF')),
  CHECK ("status" IN ('DRAFT','PUBLISHED','ARCHIVED'))
);
CREATE INDEX "InstituteNotice_instituteId_createdAt_idx" ON "InstituteNotice" ("instituteId", "createdAt");

CREATE TABLE "TransportRoute" (
  "id" TEXT NOT NULL,
  "instituteId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "vehicleNumber" TEXT NOT NULL,
  "capacity" INTEGER NOT NULL,
  "pickupDetails" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  UNIQUE ("id", "instituteId"),
  FOREIGN KEY ("instituteId") REFERENCES "Institute" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  UNIQUE ("instituteId", "name"),
  CHECK ("capacity" BETWEEN 1 AND 1000)
);
CREATE INDEX "TransportRoute_instituteId_createdAt_idx" ON "TransportRoute" ("instituteId", "createdAt");

CREATE TABLE "TransportAssignment" (
  "id" TEXT NOT NULL,
  "instituteId" TEXT NOT NULL,
  "routeId" TEXT NOT NULL,
  "enrollmentId" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  UNIQUE ("id", "instituteId"),
  FOREIGN KEY ("instituteId") REFERENCES "Institute" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  FOREIGN KEY ("routeId", "instituteId") REFERENCES "TransportRoute" ("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
  FOREIGN KEY ("enrollmentId", "instituteId") REFERENCES "StudentEnrollment" ("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "TransportAssignment_instituteId_createdAt_idx" ON "TransportAssignment" ("instituteId", "createdAt");

CREATE TABLE "HostelRoom" (
  "id" TEXT NOT NULL,
  "instituteId" TEXT NOT NULL,
  "building" TEXT NOT NULL,
  "roomNumber" TEXT NOT NULL,
  "capacity" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  UNIQUE ("id", "instituteId"),
  FOREIGN KEY ("instituteId") REFERENCES "Institute" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  UNIQUE ("instituteId", "building", "roomNumber"),
  CHECK ("capacity" BETWEEN 1 AND 1000)
);
CREATE INDEX "HostelRoom_instituteId_createdAt_idx" ON "HostelRoom" ("instituteId", "createdAt");

CREATE TABLE "HostelAllocation" (
  "id" TEXT NOT NULL,
  "instituteId" TEXT NOT NULL,
  "roomId" TEXT NOT NULL,
  "enrollmentId" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  UNIQUE ("id", "instituteId"),
  FOREIGN KEY ("instituteId") REFERENCES "Institute" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  FOREIGN KEY ("roomId", "instituteId") REFERENCES "HostelRoom" ("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
  FOREIGN KEY ("enrollmentId", "instituteId") REFERENCES "StudentEnrollment" ("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "HostelAllocation_instituteId_createdAt_idx" ON "HostelAllocation" ("instituteId", "createdAt");

CREATE TABLE "StudentCertificate" (
  "id" TEXT NOT NULL,
  "instituteId" TEXT NOT NULL,
  "enrollmentId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "certificateNo" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "issuedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  UNIQUE ("id", "instituteId"),
  FOREIGN KEY ("instituteId") REFERENCES "Institute" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  FOREIGN KEY ("enrollmentId", "instituteId") REFERENCES "StudentEnrollment" ("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
  UNIQUE ("instituteId", "certificateNo"),
  CHECK ("status" IN ('DRAFT','ISSUED','REVOKED'))
);
CREATE INDEX "StudentCertificate_instituteId_createdAt_idx" ON "StudentCertificate" ("instituteId", "createdAt");

CREATE TABLE "CollegeDepartment" (
  "id" TEXT NOT NULL,
  "instituteId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  UNIQUE ("id", "instituteId"),
  FOREIGN KEY ("instituteId") REFERENCES "Institute" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  UNIQUE ("instituteId", "code")
);
CREATE INDEX "CollegeDepartment_instituteId_createdAt_idx" ON "CollegeDepartment" ("instituteId", "createdAt");

CREATE TABLE "CollegeDegree" (
  "id" TEXT NOT NULL,
  "instituteId" TEXT NOT NULL,
  "departmentId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "semesterCount" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  UNIQUE ("id", "instituteId"),
  FOREIGN KEY ("instituteId") REFERENCES "Institute" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  FOREIGN KEY ("departmentId", "instituteId") REFERENCES "CollegeDepartment" ("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
  UNIQUE ("instituteId", "code"),
  CHECK ("semesterCount" BETWEEN 1 AND 16)
);
CREATE INDEX "CollegeDegree_instituteId_createdAt_idx" ON "CollegeDegree" ("instituteId", "createdAt");

CREATE TABLE "CollegeSemester" (
  "id" TEXT NOT NULL,
  "instituteId" TEXT NOT NULL,
  "degreeId" TEXT NOT NULL,
  "sessionId" TEXT NOT NULL,
  "number" INTEGER NOT NULL,
  "startOn" TIMESTAMP(3) NOT NULL,
  "endOn" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("id"),
  UNIQUE ("id", "instituteId"),
  FOREIGN KEY ("instituteId") REFERENCES "Institute" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  FOREIGN KEY ("degreeId", "instituteId") REFERENCES "CollegeDegree" ("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
  FOREIGN KEY ("sessionId", "instituteId") REFERENCES "AcademicSession" ("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
  UNIQUE ("instituteId", "degreeId", "sessionId", "number"),
  CHECK ("number" BETWEEN 1 AND 16),
  CHECK ("endOn" >= "startOn")
);
CREATE INDEX "CollegeSemester_instituteId_createdAt_idx" ON "CollegeSemester" ("instituteId", "createdAt");

CREATE UNIQUE INDEX "TransportAssignment_one_active" ON "TransportAssignment" ("instituteId", "enrollmentId") WHERE "active";

CREATE UNIQUE INDEX "HostelAllocation_one_active" ON "HostelAllocation" ("instituteId", "enrollmentId") WHERE "active";

CREATE UNIQUE INDEX "LibraryLoan_one_open_title" ON "LibraryLoan" ("instituteId", "enrollmentId", "titleId") WHERE "returnedAt" IS NULL;

CREATE TABLE "SaaSPlan" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL UNIQUE,
  "monthlyPaise" INTEGER NOT NULL CHECK ("monthlyPaise" BETWEEN 0 AND 1000000000),
  "description" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "InstituteSubscription" (
  "id" TEXT PRIMARY KEY,
  "instituteId" TEXT NOT NULL REFERENCES "Institute"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "planId" TEXT NOT NULL REFERENCES "SaaSPlan"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "monthlyPaise" INTEGER NOT NULL CHECK ("monthlyPaise" >= 0),
  "startOn" TIMESTAMP(3) NOT NULL,
  "endOn" TIMESTAMP(3) NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE' CHECK ("status" IN ('ACTIVE','CANCELLED')),
  "reference" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK ("endOn" >= "startOn")
);
CREATE INDEX "InstituteSubscription_instituteId_createdAt_idx" ON "InstituteSubscription"("instituteId","createdAt");
ALTER TABLE "LearningMaterial" ADD CONSTRAINT "LearningMaterial_id_instituteId_key" UNIQUE ("id","instituteId");
CREATE TABLE "LessonCompletion" (
  "id" TEXT PRIMARY KEY,
  "instituteId" TEXT NOT NULL,
  "membershipId" TEXT NOT NULL,
  "materialId" TEXT NOT NULL,
  "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("membershipId","instituteId") REFERENCES "TenantMembership"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
  FOREIGN KEY ("materialId","instituteId") REFERENCES "LearningMaterial"("id","instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
  UNIQUE ("membershipId","materialId","instituteId")
);
CREATE INDEX "LessonCompletion_instituteId_membershipId_idx" ON "LessonCompletion"("instituteId","membershipId");
