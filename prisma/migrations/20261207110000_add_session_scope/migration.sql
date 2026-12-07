-- CreateEnum
CREATE TYPE "SessionScope" AS ENUM ('PLATFORM', 'TENANT', 'PLATFORM_IMPERSONATION');

-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "scope" "SessionScope" NOT NULL DEFAULT 'TENANT';

-- CreateIndex
CREATE INDEX "Session_userId_scope_revokedAt_idx" ON "Session"("userId", "scope", "revokedAt");

