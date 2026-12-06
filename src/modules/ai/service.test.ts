import { AIGenerationStatus } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/security/password";
import {
  generateEditorialDraft,
  getTenantAIConfig,
  reviewAIGeneration,
  updateTenantAIConfig,
} from "@/modules/ai/service";
import type { AuthContext } from "@/modules/auth/types";

const createdTenantIds: string[] = [];
const createdUserIds: string[] = [];

function makeCtx(userId: string, tenantId: string, slug: string): AuthContext {
  return {
    userId,
    email: `ai@${slug}.test`,
    name: "AI Editor",
    isPlatformAdmin: false,
    sessionId: `session-${slug}`,
    tenantId,
    tenantSlug: slug,
    tenantName: slug,
    roleKey: "TENANT_ADMIN",
    roleName: "Admin",
    permissions: ["ai.use", "ai.manage"],
  };
}

describe("AI assistant service (integration)", () => {
  afterAll(async () => {
    if (createdTenantIds.length > 0) {
      await prisma.auditLog.deleteMany({
        where: { tenantId: { in: createdTenantIds } },
      });
      await prisma.tenant.deleteMany({
        where: { id: { in: createdTenantIds } },
      });
    }
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
    await prisma.$disconnect();
  });

  it("encrypts keys without exposing them, warns on missing facts, enforces quota, and isolates tenants", async () => {
    const suffix = Date.now().toString(36);
    const tenantA = await prisma.tenant.create({
      data: { name: `AI A ${suffix}`, slug: `ai-a-${suffix}` },
    });
    const tenantB = await prisma.tenant.create({
      data: { name: `AI B ${suffix}`, slug: `ai-b-${suffix}` },
    });
    createdTenantIds.push(tenantA.id, tenantB.id);

    const user = await prisma.user.create({
      data: {
        email: `ai-user-${suffix}@moinho.test`,
        name: "AI User",
        passwordHash: hashPassword("StrongPass#2026"),
      },
    });
    createdUserIds.push(user.id);

    const ctxA = makeCtx(user.id, tenantA.id, tenantA.slug);
    const ctxB = makeCtx(user.id, tenantB.id, tenantB.slug);

    // Save config with sensitive API key
    const savedConfig = await updateTenantAIConfig(ctxA, {
      provider: "editorial_assist",
      model: "editorial-v1",
      monthlyTokenQuota: 1000,
      isEnabled: true,
      apiKey: "sk-live-never-leak-this-key",
    });
    expect(savedConfig.hasApiKey).toBe(true);
    expect(JSON.stringify(savedConfig)).not.toContain("sk-live");

    const fetchedConfig = await getTenantAIConfig(tenantA.id);
    expect(fetchedConfig.hasApiKey).toBe(true);
    expect(JSON.stringify(fetchedConfig)).not.toContain("sk-live");

    // Generate draft without confirmed facts -> PENDING_REVIEW + warning
    const gen = await generateEditorialDraft(ctxA, {
      taskType: "product_description",
      topic: "Moinho Industrial",
      confirmedFacts: [],
    });
    expect(gen.status).toBe(AIGenerationStatus.PENDING_REVIEW);
    expect(Array.isArray(gen.warnings)).toBe(true);
    expect((gen.warnings as string[]).length).toBeGreaterThan(0);

    // Cross-tenant review blocked
    await expect(reviewAIGeneration(ctxB, gen.id, { decision: "ACCEPTED" })).rejects.toThrow(
      AppDomainError,
    );

    const reviewed = await reviewAIGeneration(ctxA, gen.id, { decision: "ACCEPTED" });
    expect(reviewed.status).toBe(AIGenerationStatus.ACCEPTED);

    // Simulate quota exceeded (lower quota below tokens used)
    await prisma.aIProviderConfig.update({
      where: { tenantId: tenantA.id },
      data: { monthlyTokenQuota: 1 },
    });

    await expect(
      generateEditorialDraft(ctxA, {
        taskType: "hero_copy",
        topic: "Home",
      }),
    ).rejects.toThrow(AppDomainError);
  });
});
