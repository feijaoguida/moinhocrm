import { ContentStatus } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/security/password";
import type { AuthContext } from "@/modules/auth/types";
import {
  createBanner,
  createProjectCase,
  createPromotion,
  getActiveBanners,
  getActivePromotions,
  getPublishedProjectCases,
} from "@/modules/campaigns/service";

const createdTenantIds: string[] = [];
const createdUserIds: string[] = [];

function makeCtx(userId: string, tenantId: string, slug: string): AuthContext {
  return {
    userId,
    email: `camp@${slug}.test`,
    name: "Campaign Manager",
    isPlatformAdmin: false,
    sessionId: `session-${slug}`,
    tenantId,
    tenantSlug: slug,
    tenantName: slug,
    roleKey: "TENANT_ADMIN",
    roleName: "Admin",
    permissions: ["campaigns.manage", "articles.manage"],
  };
}

describe("campaigns and project cases service (integration)", () => {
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

  it("filters active banners/promotions by date window and isolates tenants", async () => {
    const suffix = Date.now().toString(36);
    const tenantA = await prisma.tenant.create({
      data: { name: `Camp A ${suffix}`, slug: `camp-a-${suffix}` },
    });
    const tenantB = await prisma.tenant.create({
      data: { name: `Camp B ${suffix}`, slug: `camp-b-${suffix}` },
    });
    createdTenantIds.push(tenantA.id, tenantB.id);

    const user = await prisma.user.create({
      data: {
        email: `camp-user-${suffix}@moinho.test`,
        name: "Camp User",
        passwordHash: hashPassword("StrongPass#2026"),
      },
    });
    createdUserIds.push(user.id);

    const ctxA = makeCtx(user.id, tenantA.id, tenantA.slug);
    const now = new Date();
    const yesterday = new Date(now.getTime() - 86_400_000).toISOString();
    const tomorrow = new Date(now.getTime() + 86_400_000).toISOString();
    const twoDaysAgo = new Date(now.getTime() - 2 * 86_400_000).toISOString();

    await createBanner(ctxA, {
      title: "Banner Ativo",
      status: ContentStatus.PUBLISHED,
      startsAt: yesterday,
      endsAt: tomorrow,
    });
    await createBanner(ctxA, {
      title: "Banner Expirado",
      status: ContentStatus.PUBLISHED,
      startsAt: twoDaysAgo,
      endsAt: yesterday,
    });
    await createBanner(ctxA, {
      title: "Banner Rascunho",
      status: ContentStatus.DRAFT,
    });

    const activeBannersA = await getActiveBanners(tenantA.id, undefined, now);
    expect(activeBannersA).toHaveLength(1);
    expect(activeBannersA[0]?.title).toBe("Banner Ativo");
    await expect(getActiveBanners(tenantB.id, undefined, now)).resolves.toHaveLength(0);

    await createPromotion(ctxA, {
      title: "Campanha Consultiva",
      status: ContentStatus.PUBLISHED,
      startsAt: yesterday,
      endsAt: tomorrow,
    });
    await expect(getActivePromotions(tenantA.id, now)).resolves.toHaveLength(1);
    await expect(getActivePromotions(tenantB.id, now)).resolves.toHaveLength(0);

    const project = await createProjectCase(ctxA, {
      title: "Aplicação Grãos",
      bodyHtml: "<p>Instalação real.</p><script>alert(1)</script>",
      status: ContentStatus.PUBLISHED,
    });
    expect(project.bodySanitized).toBe("<p>Instalação real.</p>");
    await expect(getPublishedProjectCases(tenantA.id)).resolves.toHaveLength(1);
    await expect(getPublishedProjectCases(tenantB.id)).resolves.toHaveLength(0);
  });
});
