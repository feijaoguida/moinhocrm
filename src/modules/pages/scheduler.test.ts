import { ContentStatus } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { publishDueScheduledContent } from "@/modules/pages/scheduler";

const createdTenantIds: string[] = [];

describe("scheduled content publisher (idempotency & due window)", () => {
  afterAll(async () => {
    if (createdTenantIds.length > 0) {
      await prisma.auditLog.deleteMany({ where: { tenantId: { in: createdTenantIds } } });
      await prisma.tenant.deleteMany({ where: { id: { in: createdTenantIds } } });
    }
    await prisma.$disconnect();
  });

  it("publishes due pages and articles, skips future schedules, and is idempotent", async () => {
    const suffix = Date.now().toString(36);
    const tenant = await prisma.tenant.create({
      data: { name: `Cron ${suffix}`, slug: `cron-${suffix}` },
    });
    createdTenantIds.push(tenant.id);

    const now = new Date();
    const past = new Date(now.getTime() - 60_000);
    const future = new Date(now.getTime() + 3_600_000);

    const duePage = await prisma.page.create({
      data: {
        tenantId: tenant.id,
        title: "Página Vencida",
        slug: `due-page-${suffix}`,
        status: ContentStatus.SCHEDULED,
        scheduledFor: past,
      },
    });
    const futurePage = await prisma.page.create({
      data: {
        tenantId: tenant.id,
        title: "Página Futura",
        slug: `future-page-${suffix}`,
        status: ContentStatus.SCHEDULED,
        scheduledFor: future,
      },
    });

    const dueArticle = await prisma.article.create({
      data: {
        tenantId: tenant.id,
        title: "Artigo Vencido",
        slug: `due-article-${suffix}`,
        bodySanitized: "<p>Conteúdo técnico</p>",
        status: ContentStatus.SCHEDULED,
        scheduledFor: past,
      },
    });
    const futureArticle = await prisma.article.create({
      data: {
        tenantId: tenant.id,
        title: "Artigo Futuro",
        slug: `future-article-${suffix}`,
        bodySanitized: "<p>Conteúdo futuro</p>",
        status: ContentStatus.SCHEDULED,
        scheduledFor: future,
      },
    });

    const firstRun = await publishDueScheduledContent(now);
    expect(firstRun.pageIds).toContain(duePage.id);
    expect(firstRun.pageIds).not.toContain(futurePage.id);
    expect(firstRun.articleIds).toContain(dueArticle.id);
    expect(firstRun.articleIds).not.toContain(futureArticle.id);

    const refreshedDuePage = await prisma.page.findUnique({ where: { id: duePage.id } });
    expect(refreshedDuePage?.status).toBe(ContentStatus.PUBLISHED);
    expect(refreshedDuePage?.publishedRevisionId).toBeTruthy();
    expect(refreshedDuePage?.scheduledFor).toBeNull();

    const refreshedFuturePage = await prisma.page.findUnique({ where: { id: futurePage.id } });
    expect(refreshedFuturePage?.status).toBe(ContentStatus.SCHEDULED);

    const refreshedDueArticle = await prisma.article.findUnique({ where: { id: dueArticle.id } });
    expect(refreshedDueArticle?.status).toBe(ContentStatus.PUBLISHED);

    const refreshedFutureArticle = await prisma.article.findUnique({
      where: { id: futureArticle.id },
    });
    expect(refreshedFutureArticle?.status).toBe(ContentStatus.SCHEDULED);

    // Second run must be idempotent for our items
    const secondRun = await publishDueScheduledContent(now);
    expect(secondRun.pageIds).not.toContain(duePage.id);
    expect(secondRun.articleIds).not.toContain(dueArticle.id);
  });
});
