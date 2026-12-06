import { ContentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/modules/audit/service";

export interface PublishScheduledResult {
  publishedPages: number;
  publishedArticles: number;
  pageIds: string[];
  articleIds: string[];
}

/**
 * Publishes all pages and articles whose scheduledFor timestamp has elapsed.
 * Safe and idempotent across repeated invocations.
 */
export async function publishDueScheduledContent(
  now: Date = new Date(),
): Promise<PublishScheduledResult> {
  const [duePages, dueArticles] = await Promise.all([
    prisma.page.findMany({
      where: {
        status: ContentStatus.SCHEDULED,
        scheduledFor: { lte: now },
      },
      select: {
        id: true,
        tenantId: true,
        title: true,
        slug: true,
        summary: true,
        templateKey: true,
        seoTitle: true,
        seoDescription: true,
        canonicalUrl: true,
        ogImageUrl: true,
        robotsIndex: true,
        robotsFollow: true,
      },
    }),
    prisma.article.findMany({
      where: {
        status: ContentStatus.SCHEDULED,
        scheduledFor: { lte: now },
      },
      select: {
        id: true,
        tenantId: true,
        slug: true,
      },
    }),
  ]);

  const publishedPageIds: string[] = [];
  for (const page of duePages) {
    const published = await prisma.$transaction(async (tx) => {
      // Re-check inside transaction for concurrency safety
      const locked = await tx.page.findFirst({
        where: {
          id: page.id,
          status: ContentStatus.SCHEDULED,
          scheduledFor: { lte: now },
        },
        select: { id: true },
      });
      if (!locked) return false;

      const [latestRevision, sections] = await Promise.all([
        tx.pageRevision.findFirst({
          where: { pageId: page.id, tenantId: page.tenantId },
          orderBy: { version: "desc" },
          select: { version: true },
        }),
        tx.pageSection.findMany({
          where: { pageId: page.id, tenantId: page.tenantId },
          orderBy: [{ position: "asc" }, { createdAt: "asc" }],
          select: {
            id: true,
            type: true,
            schemaVersion: true,
            position: true,
            variant: true,
            isVisible: true,
            data: true,
          },
        }),
      ]);

      const revision = await tx.pageRevision.create({
        data: {
          tenantId: page.tenantId,
          pageId: page.id,
          version: (latestRevision?.version ?? 0) + 1,
          title: page.title,
          slug: page.slug,
          summary: page.summary,
          templateKey: page.templateKey,
          status: ContentStatus.PUBLISHED,
          snapshot: {
            title: page.title,
            slug: page.slug,
            summary: page.summary,
            templateKey: page.templateKey,
            status: ContentStatus.PUBLISHED,
            seoTitle: page.seoTitle,
            seoDescription: page.seoDescription,
            canonicalUrl: page.canonicalUrl,
            ogImageUrl: page.ogImageUrl,
            robotsIndex: page.robotsIndex,
            robotsFollow: page.robotsFollow,
            sections,
          } as object,
        },
        select: { id: true },
      });

      await tx.page.update({
        where: { id: page.id },
        data: {
          status: ContentStatus.PUBLISHED,
          publishedAt: now,
          scheduledFor: null,
          publishedRevisionId: revision.id,
          hasUnpublishedChanges: false,
        },
      });

      return true;
    });

    if (published) {
      publishedPageIds.push(page.id);
      await recordAuditLog({
        tenantId: page.tenantId,
        actorUserId: null,
        action: "pages.scheduled_publish",
        resource: "page",
        resourceId: page.id,
        metadata: { slug: page.slug, publishedAt: now.toISOString() },
      });
    }
  }

  const publishedArticleIds: string[] = [];
  for (const article of dueArticles) {
    const res = await prisma.article.updateMany({
      where: {
        id: article.id,
        status: ContentStatus.SCHEDULED,
        scheduledFor: { lte: now },
      },
      data: {
        status: ContentStatus.PUBLISHED,
        publishedAt: now,
        scheduledFor: null,
      },
    });

    if (res.count > 0) {
      publishedArticleIds.push(article.id);
      await recordAuditLog({
        tenantId: article.tenantId,
        actorUserId: null,
        action: "articles.scheduled_publish",
        resource: "article",
        resourceId: article.id,
        metadata: { slug: article.slug, publishedAt: now.toISOString() },
      });
    }
  }

  return {
    publishedPages: publishedPageIds.length,
    publishedArticles: publishedArticleIds.length,
    pageIds: publishedPageIds,
    articleIds: publishedArticleIds,
  };
}
