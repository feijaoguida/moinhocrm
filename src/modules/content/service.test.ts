import { ContentStatus } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/security/password";
import type { AuthContext } from "@/modules/auth/types";
import {
  createArticle,
  getPublishedArticleBySlug,
  getPublishedArticles,
} from "@/modules/content/service";

const createdTenantIds: string[] = [];
const createdUserIds: string[] = [];

function makeCtx(userId: string, tenantId: string, slug: string): AuthContext {
  return {
    userId,
    email: `editor@${slug}.test`,
    name: "Editor",
    isPlatformAdmin: false,
    sessionId: `session-${slug}`,
    tenantId,
    tenantSlug: slug,
    tenantName: slug,
    roleKey: "EDITOR",
    roleName: "Editor",
    permissions: ["pages.read", "articles.manage"],
  };
}

describe("articles content service (integration)", () => {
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

  it("sanitizes HTML body and isolates published articles per tenant", async () => {
    const suffix = Date.now().toString(36);
    const tenantA = await prisma.tenant.create({
      data: { name: `Art A ${suffix}`, slug: `art-a-${suffix}` },
    });
    const tenantB = await prisma.tenant.create({
      data: { name: `Art B ${suffix}`, slug: `art-b-${suffix}` },
    });
    createdTenantIds.push(tenantA.id, tenantB.id);

    const user = await prisma.user.create({
      data: {
        email: `art-editor-${suffix}@moinho.test`,
        name: "Articles Editor",
        passwordHash: hashPassword("TestPass#2026"),
      },
    });
    createdUserIds.push(user.id);

    const ctxA = makeCtx(user.id, tenantA.id, tenantA.slug);

    const draft = await createArticle(ctxA, {
      title: "Rascunho Técnico",
      bodyHtml: "<p>Conteúdo não publicado</p>",
      status: ContentStatus.DRAFT,
    });
    expect(draft.status).toBe(ContentStatus.DRAFT);

    const published = await createArticle(ctxA, {
      title: "Moagem Fina",
      bodyHtml: '<p>Guia técnico</p><script>alert("xss")</script>',
      status: ContentStatus.PUBLISHED,
    });
    expect(published.bodySanitized).toBe("<p>Guia técnico</p>");

    const publicListA = await getPublishedArticles(tenantA.id);
    expect(publicListA).toHaveLength(1);
    expect(publicListA[0]?.slug).toBe("moagem-fina");

    await expect(getPublishedArticleBySlug(tenantA.id, "rascunho-tecnico")).resolves.toBeNull();
    await expect(getPublishedArticleBySlug(tenantB.id, "moagem-fina")).resolves.toBeNull();
    await expect(getPublishedArticles(tenantB.id)).resolves.toHaveLength(0);
  });
});
