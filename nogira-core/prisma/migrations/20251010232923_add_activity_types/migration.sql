-- AlterTable
ALTER TABLE "Workspace" ADD COLUMN     "activityTypeSchemeId" TEXT;

-- CreateTable
CREATE TABLE "ActivityType" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "icon" TEXT,
    "color" TEXT,
    "isSubtaskCapable" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ActivityType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivityTypeScheme" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ActivityTypeScheme_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivityTypeSchemeNode" (
    "id" TEXT NOT NULL,
    "schemeId" TEXT NOT NULL,
    "typeId" TEXT NOT NULL,
    "parentId" TEXT,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ActivityTypeSchemeNode_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ActivityType_key_key" ON "ActivityType"("key");

-- CreateIndex
CREATE INDEX "ActivityType_key_idx" ON "ActivityType"("key");

-- CreateIndex
CREATE UNIQUE INDEX "ActivityTypeScheme_name_key" ON "ActivityTypeScheme"("name");

-- CreateIndex
CREATE INDEX "ActivityTypeScheme_name_idx" ON "ActivityTypeScheme"("name");

-- CreateIndex
CREATE INDEX "ActivityTypeSchemeNode_schemeId_parentId_orderIndex_idx" ON "ActivityTypeSchemeNode"("schemeId", "parentId", "orderIndex");

-- CreateIndex
CREATE UNIQUE INDEX "ActivityTypeSchemeNode_schemeId_typeId_key" ON "ActivityTypeSchemeNode"("schemeId", "typeId");

-- CreateIndex
CREATE INDEX "Workspace_activityTypeSchemeId_idx" ON "Workspace"("activityTypeSchemeId");

-- AddForeignKey
ALTER TABLE "Workspace" ADD CONSTRAINT "Workspace_activityTypeSchemeId_fkey" FOREIGN KEY ("activityTypeSchemeId") REFERENCES "ActivityTypeScheme"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityTypeSchemeNode" ADD CONSTRAINT "ActivityTypeSchemeNode_schemeId_fkey" FOREIGN KEY ("schemeId") REFERENCES "ActivityTypeScheme"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityTypeSchemeNode" ADD CONSTRAINT "ActivityTypeSchemeNode_typeId_fkey" FOREIGN KEY ("typeId") REFERENCES "ActivityType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityTypeSchemeNode" ADD CONSTRAINT "ActivityTypeSchemeNode_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "ActivityTypeSchemeNode"("id") ON DELETE SET NULL ON UPDATE CASCADE;
