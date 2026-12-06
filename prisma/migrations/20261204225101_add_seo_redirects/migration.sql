-- AlterTable
ALTER TABLE "SiteSetting" ADD COLUMN     "ga4MeasurementId" TEXT,
ADD COLUMN     "googleSiteVerification" TEXT,
ADD COLUMN     "gtmContainerId" TEXT;

-- CreateTable
CREATE TABLE "Redirect" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "fromPath" TEXT NOT NULL,
    "toPath" TEXT NOT NULL,
    "statusCode" INTEGER NOT NULL DEFAULT 301,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Redirect_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Redirect_tenantId_isActive_idx" ON "Redirect"("tenantId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "Redirect_tenantId_fromPath_key" ON "Redirect"("tenantId", "fromPath");

-- AddForeignKey
ALTER TABLE "Redirect" ADD CONSTRAINT "Redirect_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
