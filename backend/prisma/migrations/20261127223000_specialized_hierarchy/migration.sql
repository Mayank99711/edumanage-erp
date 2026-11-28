-- Additive only. No alteration of existing academic records.
BEGIN;
CREATE UNIQUE INDEX "Institute_id_typeId_key" ON "Institute"("id", "typeId");
CREATE TABLE "AcademicHierarchyTemplate" (
 "id" TEXT PRIMARY KEY, "typeId" TEXT NOT NULL, "version" INTEGER NOT NULL, "definition" JSONB NOT NULL,
 CONSTRAINT "AcademicHierarchyTemplate_version_check" CHECK ("version" > 0),
 CONSTRAINT "AcademicHierarchyTemplate_typeId_fkey" FOREIGN KEY ("typeId") REFERENCES "InstituteType"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 UNIQUE ("typeId", "version"), UNIQUE ("id", "typeId")
);
CREATE TABLE "InstitutionAcademicHierarchy" (
 "id" TEXT PRIMARY KEY, "instituteId" TEXT NOT NULL UNIQUE, "typeId" TEXT NOT NULL, "templateId" TEXT NOT NULL,
 UNIQUE ("instituteId", "typeId"), UNIQUE ("id", "instituteId"),
 FOREIGN KEY ("instituteId", "typeId") REFERENCES "Institute"("id", "typeId") ON DELETE RESTRICT ON UPDATE CASCADE,
 FOREIGN KEY ("templateId", "typeId") REFERENCES "AcademicHierarchyTemplate"("id", "typeId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE TABLE "AcademicHierarchyNode" (
 "id" TEXT PRIMARY KEY, "instituteId" TEXT NOT NULL, "hierarchyId" TEXT NOT NULL, "parentId" TEXT,
 "kind" TEXT NOT NULL, "code" TEXT NOT NULL, "name" TEXT NOT NULL, "description" TEXT,
 "displayOrder" INTEGER NOT NULL DEFAULT 0, "active" BOOLEAN NOT NULL DEFAULT TRUE, "version" INTEGER NOT NULL DEFAULT 0,
 UNIQUE ("hierarchyId", "code"), UNIQUE ("id", "hierarchyId", "instituteId"), UNIQUE ("id", "instituteId"),
 CHECK ("parentId" IS NULL OR "parentId" <> "id"), CHECK ("displayOrder" >= 0), CHECK ("version" >= 0),
 FOREIGN KEY ("hierarchyId", "instituteId") REFERENCES "InstitutionAcademicHierarchy"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
 FOREIGN KEY ("parentId", "hierarchyId", "instituteId") REFERENCES "AcademicHierarchyNode"("id", "hierarchyId", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "AcademicHierarchyNode_scope_order_idx" ON "AcademicHierarchyNode"("instituteId", "hierarchyId", "parentId", "displayOrder");
CREATE TABLE "HierarchyMembership" (
 "id" TEXT PRIMARY KEY, "instituteId" TEXT NOT NULL, "nodeId" TEXT NOT NULL, "membershipId" TEXT NOT NULL,
 "role" TEXT NOT NULL CHECK ("role" IN ('INSTRUCTOR','LEARNER')), "active" BOOLEAN NOT NULL DEFAULT TRUE,
 UNIQUE ("nodeId", "membershipId"),
 FOREIGN KEY ("nodeId", "instituteId") REFERENCES "AcademicHierarchyNode"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
 FOREIGN KEY ("membershipId", "instituteId") REFERENCES "TenantMembership"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "HierarchyMembership_scope_idx" ON "HierarchyMembership"("instituteId", "membershipId", "active");
CREATE TABLE "HierarchyActivity" (
 "id" TEXT PRIMARY KEY, "instituteId" TEXT NOT NULL, "nodeId" TEXT NOT NULL,
 "kind" TEXT NOT NULL CHECK ("kind" IN ('LESSON','PRACTICAL','RESEARCH','ONLINE','RESOURCE','ASSIGNMENT')),
 "title" TEXT NOT NULL, "content" TEXT NOT NULL, "startsAt" TIMESTAMP(3), "published" BOOLEAN NOT NULL DEFAULT FALSE,
 "version" INTEGER NOT NULL DEFAULT 0 CHECK ("version" >= 0),
 FOREIGN KEY ("nodeId", "instituteId") REFERENCES "AcademicHierarchyNode"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "HierarchyActivity_scope_idx" ON "HierarchyActivity"("instituteId", "nodeId", "published");
CREATE TABLE "HierarchyApplication" (
 "id" TEXT PRIMARY KEY, "instituteId" TEXT NOT NULL, "nodeId" TEXT NOT NULL,
 "applicantName" TEXT NOT NULL, "email" TEXT NOT NULL, "phone" TEXT NOT NULL,
 "status" TEXT NOT NULL DEFAULT 'PENDING' CHECK ("status" IN ('PENDING','UNDER_REVIEW','APPROVED','REJECTED')),
 "membershipId" TEXT, "version" INTEGER NOT NULL DEFAULT 0 CHECK ("version" >= 0), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE ("instituteId", "nodeId", "email"),
 CHECK (("status" = 'APPROVED') = ("membershipId" IS NOT NULL)),
 FOREIGN KEY ("nodeId", "instituteId") REFERENCES "AcademicHierarchyNode"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE,
 FOREIGN KEY ("membershipId", "instituteId") REFERENCES "TenantMembership"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "HierarchyApplication_instituteId_status_idx" ON "HierarchyApplication"("instituteId", "status");
COMMIT;
