-- AlterTable
ALTER TABLE "Domain" ADD COLUMN     "lastCheckedAt" TIMESTAMP(3),
ADD COLUMN     "redirectToHostname" TEXT,
ADD COLUMN     "verificationJson" JSONB;

-- AlterTable
ALTER TABLE "Tenant" ADD COLUMN     "allowCustomDomains" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "planKey" TEXT NOT NULL DEFAULT 'starter';

