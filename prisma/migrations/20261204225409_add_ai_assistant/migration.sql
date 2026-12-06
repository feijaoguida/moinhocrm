-- CreateEnum
CREATE TYPE "AIGenerationStatus" AS ENUM ('PENDING_REVIEW', 'ACCEPTED', 'DISCARDED', 'FAILED');

-- CreateTable
CREATE TABLE "AIProviderConfig" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'editorial_assist',
    "model" TEXT NOT NULL DEFAULT 'editorial-v1',
    "encryptedApiKey" TEXT,
    "monthlyTokenQuota" INTEGER NOT NULL DEFAULT 250000,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AIProviderConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIGeneration" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "actorUserId" TEXT,
    "taskType" TEXT NOT NULL,
    "promptVersion" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "inputContext" JSONB NOT NULL,
    "outputData" JSONB,
    "warnings" JSONB,
    "status" "AIGenerationStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "promptTokens" INTEGER NOT NULL DEFAULT 0,
    "completionTokens" INTEGER NOT NULL DEFAULT 0,
    "reviewedByUserId" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AIGeneration_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AIProviderConfig_tenantId_key" ON "AIProviderConfig"("tenantId");

-- CreateIndex
CREATE INDEX "AIGeneration_tenantId_createdAt_idx" ON "AIGeneration"("tenantId", "createdAt");

-- CreateIndex
CREATE INDEX "AIGeneration_tenantId_status_idx" ON "AIGeneration"("tenantId", "status");

-- AddForeignKey
ALTER TABLE "AIProviderConfig" ADD CONSTRAINT "AIProviderConfig_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIGeneration" ADD CONSTRAINT "AIGeneration_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
