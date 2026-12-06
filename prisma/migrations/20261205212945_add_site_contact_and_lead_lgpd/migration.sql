-- AlterTable
ALTER TABLE "Lead" ADD COLUMN     "consentAccepted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "consentAt" TIMESTAMP(3),
ADD COLUMN     "consentVersion" TEXT,
ADD COLUMN     "originPath" TEXT;

-- AlterTable
ALTER TABLE "SiteSetting" ADD COLUMN     "leadNotificationEmail" TEXT,
ADD COLUMN     "logoMediaId" TEXT,
ADD COLUMN     "whatsappNumber" TEXT;
