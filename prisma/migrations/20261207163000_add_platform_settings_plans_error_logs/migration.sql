-- CreateEnum
CREATE TYPE "ErrorLogLevel" AS ENUM ('WARN', 'ERROR', 'FATAL');

-- AlterTable
ALTER TABLE "SiteSetting" ADD COLUMN     "faviconMediaId" TEXT,
ADD COLUMN     "themeTokens" JSONB;

-- CreateTable
CREATE TABLE "PlatformSetting" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "brandName" TEXT NOT NULL DEFAULT 'MoinhoCMS',
    "tagline" TEXT,
    "themeKey" TEXT NOT NULL DEFAULT 'industrial-default',
    "themeTokens" JSONB,
    "logoUrl" TEXT,
    "darkLogoUrl" TEXT,
    "faviconUrl" TEXT,
    "landingContentJson" JSONB,
    "errorLogRetentionDays" INTEGER NOT NULL DEFAULT 30,
    "errorLogAutoRecycleEnabled" BOOLEAN NOT NULL DEFAULT true,
    "errorLogMaxRows" INTEGER NOT NULL DEFAULT 5000,
    "updatedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlatformSetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformPlan" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "badge" TEXT,
    "subtitle" TEXT NOT NULL,
    "priceLabel" TEXT NOT NULL DEFAULT 'Sob consulta',
    "billingCycle" TEXT NOT NULL DEFAULT 'custom',
    "ctaLabel" TEXT NOT NULL DEFAULT 'Solicitar demonstração',
    "features" JSONB NOT NULL,
    "limits" JSONB,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlatformPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SystemErrorLog" (
    "id" TEXT NOT NULL,
    "level" "ErrorLogLevel" NOT NULL DEFAULT 'ERROR',
    "source" TEXT NOT NULL,
    "code" TEXT,
    "message" TEXT NOT NULL,
    "stack" TEXT,
    "path" TEXT,
    "method" TEXT,
    "statusCode" INTEGER,
    "tenantId" TEXT,
    "userId" TEXT,
    "requestId" TEXT,
    "fingerprint" TEXT NOT NULL,
    "occurrences" INTEGER NOT NULL DEFAULT 1,
    "metadata" JSONB,
    "resolvedAt" TIMESTAMP(3),
    "resolvedByUserId" TEXT,
    "firstSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SystemErrorLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PlatformPlan_key_key" ON "PlatformPlan"("key");

-- CreateIndex
CREATE INDEX "PlatformPlan_isActive_position_idx" ON "PlatformPlan"("isActive", "position");

-- CreateIndex
CREATE INDEX "SystemErrorLog_resolvedAt_createdAt_idx" ON "SystemErrorLog"("resolvedAt", "createdAt");

-- CreateIndex
CREATE INDEX "SystemErrorLog_level_createdAt_idx" ON "SystemErrorLog"("level", "createdAt");

-- CreateIndex
CREATE INDEX "SystemErrorLog_tenantId_createdAt_idx" ON "SystemErrorLog"("tenantId", "createdAt");

-- CreateIndex
CREATE INDEX "SystemErrorLog_fingerprint_resolvedAt_idx" ON "SystemErrorLog"("fingerprint", "resolvedAt");

-- CreateIndex
CREATE INDEX "SystemErrorLog_lastSeenAt_idx" ON "SystemErrorLog"("lastSeenAt");

-- AddForeignKey
ALTER TABLE "SystemErrorLog" ADD CONSTRAINT "SystemErrorLog_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

