-- CreateTable
CREATE TABLE "FoundationCheck" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FoundationCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InstituteType" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "InstituteType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscoveryCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT false,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "typeId" TEXT NOT NULL,
    "parentId" TEXT,

    CONSTRAINT "DiscoveryCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Institute" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "typeId" TEXT NOT NULL,
    "categoryId" TEXT,
    "location" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "approved" BOOLEAN NOT NULL DEFAULT false,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Institute_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublicSection" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PublicSection_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "InstituteType_slug_key" ON "InstituteType"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "DiscoveryCategory_slug_key" ON "DiscoveryCategory"("slug");

-- CreateIndex
CREATE INDEX "DiscoveryCategory_typeId_parentId_idx" ON "DiscoveryCategory"("typeId", "parentId");

-- CreateIndex
CREATE UNIQUE INDEX "Institute_slug_key" ON "Institute"("slug");

-- CreateIndex
CREATE INDEX "Institute_approved_published_createdAt_idx" ON "Institute"("approved", "published", "createdAt");

-- CreateIndex
CREATE INDEX "PublicSection_instituteId_published_idx" ON "PublicSection"("instituteId", "published");

-- AddForeignKey
ALTER TABLE "DiscoveryCategory" ADD CONSTRAINT "DiscoveryCategory_typeId_fkey" FOREIGN KEY ("typeId") REFERENCES "InstituteType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiscoveryCategory" ADD CONSTRAINT "DiscoveryCategory_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "DiscoveryCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Institute" ADD CONSTRAINT "Institute_typeId_fkey" FOREIGN KEY ("typeId") REFERENCES "InstituteType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Institute" ADD CONSTRAINT "Institute_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "DiscoveryCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicSection" ADD CONSTRAINT "PublicSection_instituteId_fkey" FOREIGN KEY ("instituteId") REFERENCES "Institute"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
