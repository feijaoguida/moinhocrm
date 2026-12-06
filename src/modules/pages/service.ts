import { ContentStatus } from "@prisma/client";
import { z } from "zod";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { isSafeHref } from "@/lib/security/sanitize";
import { isReservedPageSlug, normalizeSlug } from "@/lib/validation/slug";
import { recordAuditLog } from "@/modules/audit/service";
import type { AuthContext } from "@/modules/auth/types";
import { upsertAutoRedirectInTx } from "@/modules/seo/service";

const MAX_LIST_LIMIT = 100;

export const createPageInputSchema = z.object({
  title: z.string().trim().min(1).max(160),
  slug: z.string().trim().min(1).max(160).optional(),
  summary: z.string().trim().max(500).nullable().optional(),
  templateKey: z.string().trim().min(1).max(64).default("default"),
  seoTitle: z.string().trim().max(160).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
  canonicalUrl: z
    .string()
    .trim()
    .max(500)
    .refine((val) => isSafeHref(val), "URL canônica inválida.")
    .nullable()
    .optional(),
  ogImageUrl: z
    .string()
    .trim()
    .max(500)
    .refine((val) => isSafeHref(val), "URL de imagem social inválida.")
    .nullable()
    .optional(),
  robotsIndex: z.boolean().optional(),
  robotsFollow: z.boolean().optional(),
  createRedirectOnSlugChange: z.boolean().optional(),
});

export const updatePageInputSchema = createPageInputSchema.partial();

export const setPageStatusInputSchema = z.object({
  status: z.nativeEnum(ContentStatus),
  scheduledFor: z.string().datetime().nullable().optional(),
});

export interface PageSectionSnapshotItem {
  id?: string;
  type: string;
  schemaVersion: number;
  position: number;
  variant: string;
  isVisible: boolean;
  data: unknown;
}

function buildPageSnapshot(
  page: {
    title: string;
    slug: string;
    summary: string | null;
    templateKey: string;
    status: ContentStatus;
    seoTitle: string | null;
    seoDescription: string | null;
    canonicalUrl: string | null;
    ogImageUrl?: string | null;
    robotsIndex: boolean;
    robotsFollow: boolean;
  },
  sections?: PageSectionSnapshotItem[],
) {
  return {
    title: page.title,
    slug: page.slug,
    summary: page.summary,
    templateKey: page.templateKey,
    status: page.status,
    seoTitle: page.seoTitle,
    seoDescription: page.seoDescription,
    canonicalUrl: page.canonicalUrl,
    ogImageUrl: page.ogImageUrl ?? null,
    robotsIndex: page.robotsIndex,
    robotsFollow: page.robotsFollow,
    ...(sections ? { sections } : {}),
  };
}

/**
 * Extracts visible RenderableSection items from a published PageRevision snapshot if present.
 */
export function extractPublishedSectionsFromRevision(snapshot: unknown): Array<{
  id: string;
  type: string;
  variant: string;
  isVisible: boolean;
  data: unknown;
}> | null {
  if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) {
    return null;
  }
  const rawSections = (snapshot as Record<string, unknown>).sections;
  if (!Array.isArray(rawSections)) {
    return null;
  }
  return rawSections
    .filter(
      (item): item is PageSectionSnapshotItem =>
        Boolean(item) &&
        typeof item === "object" &&
        (item as Record<string, unknown>).isVisible !== false,
    )
    .map((item, idx) => ({
      id: typeof item.id === "string" && item.id ? item.id : `rev-sec-${idx}`,
      type: item.type,
      variant: item.variant || "default",
      isVisible: true,
      data: item.data,
    }));
}

function resolveValidatedSlug(rawSlug: string): string {
  const slug = normalizeSlug(rawSlug);
  if (!slug) {
    throw new AppDomainError("INVALID_SLUG", "Informe um slug válido.", 400);
  }
  if (isReservedPageSlug(slug)) {
    throw new AppDomainError("RESERVED_SLUG", "Este slug é reservado pelo sistema.", 400);
  }
  return slug;
}

/**
 * Lists pages strictly scoped to the provided tenantId with bounded pagination.
 */
export async function listPages(
  tenantId: string,
  options?: { status?: ContentStatus; search?: string; limit?: number; cursor?: string },
) {
  const limit = Math.min(Math.max(options?.limit ?? 50, 1), MAX_LIST_LIMIT);
  const search = options?.search?.trim();

  return prisma.page.findMany({
    where: {
      tenantId,
      ...(options?.status ? { status: options.status } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" } },
              { slug: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    ...(options?.cursor ? { cursor: { id: options.cursor }, skip: 1 } : {}),
    take: limit,
    select: {
      id: true,
      tenantId: true,
      title: true,
      slug: true,
      summary: true,
      templateKey: true,
      status: true,
      publishedAt: true,
      scheduledFor: true,
      publishedRevisionId: true,
      hasUnpublishedChanges: true,
      seoTitle: true,
      seoDescription: true,
      canonicalUrl: true,
      ogImageUrl: true,
      robotsIndex: true,
      robotsFollow: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

/**
 * Fetches a single page and its recent revisions strictly within the tenant scope.
 */
export async function getPageById(tenantId: string, pageId: string) {
  return prisma.page.findFirst({
    where: {
      id: pageId,
      tenantId,
    },
    select: {
      id: true,
      tenantId: true,
      title: true,
      slug: true,
      summary: true,
      templateKey: true,
      status: true,
      publishedAt: true,
      scheduledFor: true,
      publishedRevisionId: true,
      hasUnpublishedChanges: true,
      seoTitle: true,
      seoDescription: true,
      canonicalUrl: true,
      robotsIndex: true,
      robotsFollow: true,
      ogImageUrl: true,
      createdAt: true,
      updatedAt: true,
      revisions: {
        orderBy: { version: "desc" },
        take: 20,
        select: {
          id: true,
          version: true,
          title: true,
          slug: true,
          status: true,
          createdByUserId: true,
          createdAt: true,
        },
      },
    },
  });
}

/**
 * Creates a draft page and its initial revision v1 within the authenticated tenant.
 */
export async function createPage(
  ctx: AuthContext,
  rawInput: z.input<typeof createPageInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = createPageInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para criação da página.",
      400,
    );
  }

  const data = parsed.data;
  const slug = resolveValidatedSlug(data.slug ?? data.title);

  const existing = await prisma.page.findUnique({
    where: {
      tenantId_slug: {
        tenantId: ctx.tenantId,
        slug,
      },
    },
    select: { id: true },
  });

  if (existing) {
    throw new AppDomainError("SLUG_CONFLICT", "Já existe uma página com este slug.", 409);
  }

  const page = await prisma.$transaction(async (tx) => {
    const created = await tx.page.create({
      data: {
        tenantId: ctx.tenantId,
        title: data.title,
        slug,
        summary: data.summary ?? null,
        templateKey: data.templateKey,
        status: ContentStatus.DRAFT,
        seoTitle: data.seoTitle ?? null,
        seoDescription: data.seoDescription ?? null,
        canonicalUrl: data.canonicalUrl ?? null,
        ogImageUrl: data.ogImageUrl ?? null,
        robotsIndex: data.robotsIndex ?? true,
        robotsFollow: data.robotsFollow ?? true,
        createdByUserId: ctx.userId,
        updatedByUserId: ctx.userId,
      },
      select: {
        id: true,
        tenantId: true,
        title: true,
        slug: true,
        summary: true,
        templateKey: true,
        status: true,
        publishedAt: true,
        scheduledFor: true,
        seoTitle: true,
        seoDescription: true,
        canonicalUrl: true,
        robotsIndex: true,
        robotsFollow: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    await tx.pageRevision.create({
      data: {
        tenantId: ctx.tenantId,
        pageId: created.id,
        version: 1,
        title: created.title,
        slug: created.slug,
        summary: created.summary,
        templateKey: created.templateKey,
        status: created.status,
        snapshot: buildPageSnapshot(created) as object,
        createdByUserId: ctx.userId,
      },
    });

    return created;
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "pages.create",
    resource: "page",
    resourceId: page.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: page.slug },
  });

  return page;
}

/**
 * Updates a page owned by the active tenant and creates a new PageRevision atomically.
 */
export async function updatePage(
  ctx: AuthContext,
  pageId: string,
  rawInput: z.input<typeof updatePageInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = updatePageInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para atualização da página.",
      400,
    );
  }

  const current = await prisma.page.findFirst({
    where: { id: pageId, tenantId: ctx.tenantId },
    select: {
      id: true,
      title: true,
      slug: true,
      summary: true,
      templateKey: true,
      status: true,
      seoTitle: true,
      seoDescription: true,
      canonicalUrl: true,
      ogImageUrl: true,
      robotsIndex: true,
      robotsFollow: true,
    },
  });

  if (!current) {
    throw new AppDomainError("NOT_FOUND", "Página não encontrada.", 404);
  }

  const data = parsed.data;
  const nextSlug = data.slug !== undefined ? resolveValidatedSlug(data.slug) : current.slug;

  if (nextSlug !== current.slug) {
    const conflict = await prisma.page.findUnique({
      where: {
        tenantId_slug: {
          tenantId: ctx.tenantId,
          slug: nextSlug,
        },
      },
      select: { id: true },
    });
    if (conflict && conflict.id !== current.id) {
      throw new AppDomainError("SLUG_CONFLICT", "Já existe outra página com este slug.", 409);
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const latestRevision = await tx.pageRevision.findFirst({
      where: { pageId: current.id, tenantId: ctx.tenantId },
      orderBy: { version: "desc" },
      select: { version: true },
    });

    const nextPage = await tx.page.update({
      where: { id: current.id },
      data: {
        title: data.title ?? current.title,
        slug: nextSlug,
        summary: data.summary !== undefined ? data.summary : current.summary,
        templateKey: data.templateKey ?? current.templateKey,
        seoTitle: data.seoTitle !== undefined ? data.seoTitle : current.seoTitle,
        seoDescription:
          data.seoDescription !== undefined ? data.seoDescription : current.seoDescription,
        canonicalUrl: data.canonicalUrl !== undefined ? data.canonicalUrl : current.canonicalUrl,
        ogImageUrl: data.ogImageUrl !== undefined ? data.ogImageUrl : current.ogImageUrl,
        robotsIndex: data.robotsIndex ?? current.robotsIndex,
        robotsFollow: data.robotsFollow ?? current.robotsFollow,
        ...(current.status === ContentStatus.PUBLISHED ? { hasUnpublishedChanges: true } : {}),
        updatedByUserId: ctx.userId,
      },
      select: {
        id: true,
        tenantId: true,
        title: true,
        slug: true,
        summary: true,
        templateKey: true,
        status: true,
        publishedAt: true,
        scheduledFor: true,
        seoTitle: true,
        seoDescription: true,
        canonicalUrl: true,
        robotsIndex: true,
        robotsFollow: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (
      nextSlug !== current.slug &&
      current.status === ContentStatus.PUBLISHED &&
      data.createRedirectOnSlugChange !== false
    ) {
      await upsertAutoRedirectInTx(tx, ctx.tenantId, `/${current.slug}`, `/${nextSlug}`);
    }

    const currentSections = await tx.pageSection.findMany({
      where: { pageId: current.id, tenantId: ctx.tenantId },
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
    });

    await tx.pageRevision.create({
      data: {
        tenantId: ctx.tenantId,
        pageId: nextPage.id,
        version: (latestRevision?.version ?? 0) + 1,
        title: nextPage.title,
        slug: nextPage.slug,
        summary: nextPage.summary,
        templateKey: nextPage.templateKey,
        status: nextPage.status,
        snapshot: buildPageSnapshot(nextPage, currentSections) as object,
        createdByUserId: ctx.userId,
      },
    });

    return nextPage;
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "pages.update",
    resource: "page",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: updated.slug },
  });

  return updated;
}

/**
 * Transitions publication status for a tenant page and records an audit revision.
 */
export async function setPageStatus(
  ctx: AuthContext,
  pageId: string,
  rawInput: z.input<typeof setPageStatusInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = setPageStatusInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError("VALIDATION_ERROR", "Status de publicação inválido.", 400);
  }

  const current = await prisma.page.findFirst({
    where: { id: pageId, tenantId: ctx.tenantId },
    select: {
      id: true,
      title: true,
      slug: true,
      summary: true,
      templateKey: true,
      status: true,
      publishedAt: true,
      seoTitle: true,
      seoDescription: true,
      canonicalUrl: true,
      ogImageUrl: true,
      robotsIndex: true,
      robotsFollow: true,
    },
  });

  if (!current) {
    throw new AppDomainError("NOT_FOUND", "Página não encontrada.", 404);
  }

  const { status, scheduledFor } = parsed.data;
  let nextScheduledFor: Date | null = null;
  let nextPublishedAt = current.publishedAt;

  if (status === ContentStatus.SCHEDULED) {
    if (!scheduledFor) {
      throw new AppDomainError("SCHEDULE_REQUIRED", "Informe a data futura para agendamento.", 400);
    }
    const targetDate = new Date(scheduledFor);
    if (Number.isNaN(targetDate.getTime()) || targetDate <= new Date()) {
      throw new AppDomainError(
        "INVALID_SCHEDULE",
        "A data de agendamento deve estar no futuro.",
        400,
      );
    }
    nextScheduledFor = targetDate;
  } else if (status === ContentStatus.PUBLISHED) {
    nextPublishedAt = current.publishedAt ?? new Date();
  }

  const updated = await prisma.$transaction(async (tx) => {
    const latestRevision = await tx.pageRevision.findFirst({
      where: { pageId: current.id, tenantId: ctx.tenantId },
      orderBy: { version: "desc" },
      select: { version: true },
    });

    const nextPage = await tx.page.update({
      where: { id: current.id },
      data: {
        status,
        publishedAt: nextPublishedAt,
        scheduledFor: nextScheduledFor,
        updatedByUserId: ctx.userId,
      },
      select: {
        id: true,
        tenantId: true,
        title: true,
        slug: true,
        summary: true,
        templateKey: true,
        status: true,
        publishedAt: true,
        scheduledFor: true,
        seoTitle: true,
        seoDescription: true,
        canonicalUrl: true,
        robotsIndex: true,
        robotsFollow: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const currentSections = await tx.pageSection.findMany({
      where: { pageId: current.id, tenantId: ctx.tenantId },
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
    });

    const revision = await tx.pageRevision.create({
      data: {
        tenantId: ctx.tenantId,
        pageId: nextPage.id,
        version: (latestRevision?.version ?? 0) + 1,
        title: nextPage.title,
        slug: nextPage.slug,
        summary: nextPage.summary,
        templateKey: nextPage.templateKey,
        status: nextPage.status,
        snapshot: buildPageSnapshot(nextPage, currentSections) as object,
        createdByUserId: ctx.userId,
      },
      select: { id: true },
    });

    if (status === ContentStatus.PUBLISHED) {
      await tx.page.update({
        where: { id: nextPage.id },
        data: {
          publishedRevisionId: revision.id,
          hasUnpublishedChanges: false,
        },
      });
    }

    return nextPage;
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "pages.status_changed",
    resource: "page",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
    metadata: { from: current.status, to: updated.status },
  });

  return updated;
}

/**
 * Duplicates an existing tenant page as a new DRAFT with a unique slug.
 */
export async function duplicatePage(ctx: AuthContext, pageId: string, ipAddress?: string | null) {
  const source = await prisma.page.findFirst({
    where: { id: pageId, tenantId: ctx.tenantId },
    select: {
      id: true,
      title: true,
      slug: true,
      summary: true,
      templateKey: true,
      seoTitle: true,
      seoDescription: true,
      robotsIndex: true,
      robotsFollow: true,
    },
  });

  if (!source) {
    throw new AppDomainError("NOT_FOUND", "Página não encontrada.", 404);
  }

  let candidateSlug = `${source.slug}-copia`;
  let counter = 2;
  while (
    await prisma.page.findUnique({
      where: {
        tenantId_slug: {
          tenantId: ctx.tenantId,
          slug: candidateSlug,
        },
      },
      select: { id: true },
    })
  ) {
    candidateSlug = `${source.slug}-copia-${counter}`;
    counter += 1;
  }

  const copy = await createPage(
    ctx,
    {
      title: `${source.title} (Cópia)`,
      slug: candidateSlug,
      summary: source.summary,
      templateKey: source.templateKey,
      seoTitle: source.seoTitle,
      seoDescription: source.seoDescription,
      robotsIndex: source.robotsIndex,
      robotsFollow: source.robotsFollow,
    },
    ipAddress,
  );

  const sourceSections = await prisma.pageSection.findMany({
    where: { pageId: source.id, tenantId: ctx.tenantId },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    select: {
      type: true,
      schemaVersion: true,
      position: true,
      variant: true,
      isVisible: true,
      data: true,
    },
  });

  if (sourceSections.length > 0) {
    await prisma.pageSection.createMany({
      data: sourceSections.map((section, idx) => ({
        tenantId: ctx.tenantId,
        pageId: copy.id,
        type: section.type,
        schemaVersion: section.schemaVersion,
        position: idx,
        variant: section.variant,
        isVisible: section.isVisible,
        data: section.data as object,
      })),
    });
  }

  return copy;
}

/**
 * Archives or deletes a draft page strictly within the active tenant.
 */
export async function deletePage(ctx: AuthContext, pageId: string, ipAddress?: string | null) {
  const current = await prisma.page.findFirst({
    where: { id: pageId, tenantId: ctx.tenantId },
    select: { id: true, slug: true, status: true },
  });

  if (!current) {
    throw new AppDomainError("NOT_FOUND", "Página não encontrada.", 404);
  }

  if (current.status === ContentStatus.PUBLISHED) {
    const archived = await prisma.page.update({
      where: { id: current.id },
      data: { status: ContentStatus.ARCHIVED, updatedByUserId: ctx.userId },
      select: { id: true, status: true },
    });

    await recordAuditLog({
      tenantId: ctx.tenantId,
      actorUserId: ctx.userId,
      action: "pages.archive",
      resource: "page",
      resourceId: current.id,
      ipAddress: ipAddress ?? null,
      metadata: { slug: current.slug },
    });

    return { deleted: false, archived: true, id: archived.id };
  }

  await prisma.page.delete({
    where: { id: current.id },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "pages.delete",
    resource: "page",
    resourceId: current.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: current.slug },
  });

  return { deleted: true, archived: false, id: current.id };
}

/**
 * Lists revisions for a page strictly scoped to tenantId.
 */
export async function listPageRevisions(tenantId: string, pageId: string) {
  const page = await prisma.page.findFirst({
    where: { id: pageId, tenantId },
    select: { id: true, publishedRevisionId: true },
  });
  if (!page) {
    throw new AppDomainError("NOT_FOUND", "Página não encontrada.", 404);
  }

  const revisions = await prisma.pageRevision.findMany({
    where: { tenantId, pageId },
    orderBy: { version: "desc" },
    take: 30,
    select: {
      id: true,
      version: true,
      title: true,
      slug: true,
      status: true,
      createdByUserId: true,
      createdAt: true,
    },
  });

  return { publishedRevisionId: page.publishedRevisionId, revisions };
}

/**
 * Publishes the current working draft (metadata + PageSection) as a frozen PageRevision.
 */
export async function publishPageDraft(
  ctx: AuthContext,
  pageId: string,
  ipAddress?: string | null,
) {
  const current = await prisma.page.findFirst({
    where: { id: pageId, tenantId: ctx.tenantId },
    select: {
      id: true,
      title: true,
      slug: true,
      summary: true,
      templateKey: true,
      status: true,
      publishedAt: true,
      seoTitle: true,
      seoDescription: true,
      canonicalUrl: true,
      ogImageUrl: true,
      robotsIndex: true,
      robotsFollow: true,
    },
  });
  if (!current) {
    throw new AppDomainError("NOT_FOUND", "Página não encontrada.", 404);
  }

  const result = await prisma.$transaction(async (tx) => {
    const [latestRevision, sections] = await Promise.all([
      tx.pageRevision.findFirst({
        where: { pageId: current.id, tenantId: ctx.tenantId },
        orderBy: { version: "desc" },
        select: { version: true },
      }),
      tx.pageSection.findMany({
        where: { pageId: current.id, tenantId: ctx.tenantId },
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

    const publishedAt = current.publishedAt ?? new Date();
    const revision = await tx.pageRevision.create({
      data: {
        tenantId: ctx.tenantId,
        pageId: current.id,
        version: (latestRevision?.version ?? 0) + 1,
        title: current.title,
        slug: current.slug,
        summary: current.summary,
        templateKey: current.templateKey,
        status: ContentStatus.PUBLISHED,
        snapshot: buildPageSnapshot(
          { ...current, status: ContentStatus.PUBLISHED },
          sections,
        ) as object,
        createdByUserId: ctx.userId,
      },
      select: { id: true, version: true, createdAt: true },
    });

    const page = await tx.page.update({
      where: { id: current.id },
      data: {
        status: ContentStatus.PUBLISHED,
        publishedAt,
        scheduledFor: null,
        publishedRevisionId: revision.id,
        hasUnpublishedChanges: false,
        updatedByUserId: ctx.userId,
      },
      select: {
        id: true,
        slug: true,
        status: true,
        publishedAt: true,
        publishedRevisionId: true,
        hasUnpublishedChanges: true,
      },
    });

    return { page, revision };
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "pages.publish",
    resource: "page",
    resourceId: current.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: current.slug, version: result.revision.version },
  });

  return result;
}

/**
 * Restores a historical PageRevision snapshot into the working draft without overwriting the live page.
 */
export async function restorePageRevision(
  ctx: AuthContext,
  pageId: string,
  revisionId: string,
  ipAddress?: string | null,
) {
  const revision = await prisma.pageRevision.findFirst({
    where: { id: revisionId, pageId, tenantId: ctx.tenantId },
    select: {
      id: true,
      version: true,
      title: true,
      summary: true,
      templateKey: true,
      snapshot: true,
    },
  });
  if (!revision) {
    throw new AppDomainError("NOT_FOUND", "Revisão não encontrada.", 404);
  }

  const snap =
    revision.snapshot && typeof revision.snapshot === "object" && !Array.isArray(revision.snapshot)
      ? (revision.snapshot as Record<string, unknown>)
      : {};
  const snapSections = Array.isArray(snap.sections)
    ? (snap.sections as PageSectionSnapshotItem[])
    : null;

  await prisma.$transaction(async (tx) => {
    await tx.page.update({
      where: { id: pageId },
      data: {
        title: typeof snap.title === "string" ? snap.title : revision.title,
        summary: typeof snap.summary === "string" ? snap.summary : revision.summary,
        templateKey: typeof snap.templateKey === "string" ? snap.templateKey : revision.templateKey,
        seoTitle: typeof snap.seoTitle === "string" ? snap.seoTitle : null,
        seoDescription: typeof snap.seoDescription === "string" ? snap.seoDescription : null,
        canonicalUrl: typeof snap.canonicalUrl === "string" ? snap.canonicalUrl : null,
        ogImageUrl: typeof snap.ogImageUrl === "string" ? snap.ogImageUrl : null,
        hasUnpublishedChanges: true,
        updatedByUserId: ctx.userId,
      },
    });

    if (snapSections) {
      await tx.pageSection.deleteMany({
        where: { pageId, tenantId: ctx.tenantId },
      });
      if (snapSections.length > 0) {
        await tx.pageSection.createMany({
          data: snapSections.map((sec, idx) => ({
            tenantId: ctx.tenantId,
            pageId,
            type: sec.type,
            schemaVersion: sec.schemaVersion ?? 1,
            position: idx,
            variant: sec.variant || "default",
            isVisible: sec.isVisible ?? true,
            data: (sec.data ?? {}) as object,
          })),
        });
      }
    }
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "pages.restore",
    resource: "page",
    resourceId: pageId,
    ipAddress: ipAddress ?? null,
    metadata: { restoredVersion: revision.version },
  });

  return { restored: true, version: revision.version };
}

/**
 * Public query: returns ONLY published pages whose publishedAt is in the past/present.
 * Never returns DRAFT, SCHEDULED, ARCHIVED, or cross-tenant records.
 */
export async function getPublishedPageBySlug(tenantId: string, rawSlug: string) {
  const slug = normalizeSlug(rawSlug);
  if (!slug) {
    return null;
  }

  return prisma.page.findFirst({
    where: {
      tenantId,
      slug,
      status: ContentStatus.PUBLISHED,
      publishedAt: { lte: new Date() },
    },
    select: {
      id: true,
      tenantId: true,
      title: true,
      slug: true,
      summary: true,
      templateKey: true,
      publishedAt: true,
      publishedRevisionId: true,
      publishedRevision: {
        select: {
          id: true,
          version: true,
          snapshot: true,
        },
      },
      seoTitle: true,
      seoDescription: true,
      canonicalUrl: true,
      robotsIndex: true,
      robotsFollow: true,
      ogImageUrl: true,
      updatedAt: true,
    },
  });
}

/**
 * Checks where a page is referenced (menus and redirects) before archiving/deletion.
 */
export async function getPageUsage(tenantId: string, pageId: string) {
  const page = await prisma.page.findFirst({
    where: { id: pageId, tenantId },
    select: { id: true, slug: true },
  });
  if (!page) {
    throw new AppDomainError("NOT_FOUND", "Página não encontrada.", 404);
  }

  const targetHref = page.slug === "home" ? "/" : `/${page.slug}`;

  const [menuItems, incomingRedirects] = await Promise.all([
    prisma.menuItem.findMany({
      where: {
        tenantId,
        href: targetHref,
      },
      select: {
        id: true,
        label: true,
        menu: { select: { key: true, name: true } },
      },
    }),
    prisma.redirect.findMany({
      where: {
        tenantId,
        toPath: targetHref,
        isActive: true,
      },
      select: { id: true, fromPath: true },
    }),
  ]);

  return {
    totalReferences: menuItems.length + incomingRedirects.length,
    menuItems: menuItems.map((m) => ({
      id: m.id,
      label: m.label,
      menuKey: m.menu.key,
    })),
    incomingRedirects,
  };
}
