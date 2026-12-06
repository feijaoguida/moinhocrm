import { ContentStatus } from "@prisma/client";
import { z } from "zod";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { isSafeHref, sanitizeRichHtml } from "@/lib/security/sanitize";
import { normalizeSlug } from "@/lib/validation/slug";
import { recordAuditLog } from "@/modules/audit/service";
import type { AuthContext } from "@/modules/auth/types";

const safeOptionalHref = z
  .string()
  .trim()
  .max(500)
  .refine((val) => isSafeHref(val), "URL de destino inválida.")
  .nullable()
  .optional();

export const createBannerInputSchema = z.object({
  title: z.string().trim().min(1).max(160),
  placement: z.string().trim().min(1).max(160).default("home-top"),
  ctaLabel: z.string().trim().max(80).nullable().optional(),
  ctaHref: safeOptionalHref,
  desktopImageId: z.string().trim().min(1).nullable().optional(),
  mobileImageId: z.string().trim().min(1).nullable().optional(),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.DRAFT),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  position: z.number().int().min(0).max(999).default(0),
});

export const updateBannerInputSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  placement: z.string().trim().min(1).max(160).optional(),
  ctaLabel: z.string().trim().max(80).nullable().optional(),
  ctaHref: safeOptionalHref,
  desktopImageId: z.string().trim().min(1).nullable().optional(),
  mobileImageId: z.string().trim().min(1).nullable().optional(),
  status: z.nativeEnum(ContentStatus).optional(),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  position: z.number().int().min(0).max(999).optional(),
});

export const createPromotionInputSchema = z.object({
  title: z.string().trim().min(1).max(160),
  slug: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  rules: z.string().trim().max(2000).nullable().optional(),
  ctaLabel: z.string().trim().max(80).nullable().optional(),
  ctaHref: safeOptionalHref,
  status: z.nativeEnum(ContentStatus).default(ContentStatus.DRAFT),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
});

export const updatePromotionInputSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  slug: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  rules: z.string().trim().max(2000).nullable().optional(),
  ctaLabel: z.string().trim().max(80).nullable().optional(),
  ctaHref: safeOptionalHref,
  status: z.nativeEnum(ContentStatus).optional(),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
});

export const createProjectCaseInputSchema = z.object({
  title: z.string().trim().min(1).max(180),
  slug: z.string().trim().min(1).max(180).optional(),
  clientSector: z.string().trim().max(120).nullable().optional(),
  summary: z.string().trim().max(500).nullable().optional(),
  bodyHtml: z.string().max(100_000).nullable().optional(),
  coverImageId: z.string().trim().min(1).nullable().optional(),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.DRAFT),
});

export const updateProjectCaseInputSchema = z.object({
  title: z.string().trim().min(1).max(180).optional(),
  slug: z.string().trim().min(1).max(180).optional(),
  clientSector: z.string().trim().max(120).nullable().optional(),
  summary: z.string().trim().max(500).nullable().optional(),
  bodyHtml: z.string().max(100_000).nullable().optional(),
  coverImageId: z.string().trim().min(1).nullable().optional(),
  status: z.nativeEnum(ContentStatus).optional(),
});

async function assertTenantMediaOptional(tenantId: string, mediaAssetId?: string | null) {
  if (!mediaAssetId) return;
  const asset = await prisma.mediaAsset.findFirst({
    where: { id: mediaAssetId, tenantId },
    select: { id: true },
  });
  if (!asset) {
    throw new AppDomainError(
      "INVALID_MEDIA",
      "Imagem selecionada não pertence a este tenant.",
      400,
    );
  }
}

function parseDateWindow(startsAt?: string | null, endsAt?: string | null) {
  const start = startsAt ? new Date(startsAt) : null;
  const end = endsAt ? new Date(endsAt) : null;
  if (start && end && start >= end) {
    throw new AppDomainError(
      "INVALID_DATE_WINDOW",
      "A data final da campanha deve ser posterior à data inicial.",
      400,
    );
  }
  return { start, end };
}

export async function listBanners(tenantId: string) {
  return prisma.banner.findMany({
    where: { tenantId },
    orderBy: [{ position: "asc" }, { createdAt: "desc" }],
    take: 50,
    select: {
      id: true,
      title: true,
      placement: true,
      ctaLabel: true,
      ctaHref: true,
      desktopImageId: true,
      mobileImageId: true,
      status: true,
      startsAt: true,
      endsAt: true,
      position: true,
    },
  });
}

export async function createBanner(
  ctx: AuthContext,
  rawInput: z.input<typeof createBannerInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = createBannerInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para banner.",
      400,
    );
  }

  const data = parsed.data;
  const { start, end } = parseDateWindow(data.startsAt, data.endsAt);
  await Promise.all([
    assertTenantMediaOptional(ctx.tenantId, data.desktopImageId),
    assertTenantMediaOptional(ctx.tenantId, data.mobileImageId),
  ]);

  const banner = await prisma.banner.create({
    data: {
      tenantId: ctx.tenantId,
      title: data.title,
      placement: data.placement,
      ctaLabel: data.ctaLabel ?? null,
      ctaHref: data.ctaHref ?? null,
      desktopImageId: data.desktopImageId ?? null,
      mobileImageId: data.mobileImageId ?? null,
      status: data.status,
      startsAt: start,
      endsAt: end,
      position: data.position,
    },
    select: {
      id: true,
      title: true,
      placement: true,
      ctaLabel: true,
      ctaHref: true,
      desktopImageId: true,
      mobileImageId: true,
      status: true,
      startsAt: true,
      endsAt: true,
      position: true,
    },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "banners.create",
    resource: "banner",
    resourceId: banner.id,
    ipAddress: ipAddress ?? null,
    metadata: { placement: banner.placement, status: banner.status },
  });

  return banner;
}

export async function updateBanner(
  ctx: AuthContext,
  bannerId: string,
  rawInput: z.input<typeof updateBannerInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = updateBannerInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError("VALIDATION_ERROR", "Dados inválidos para banner.", 400);
  }

  const current = await prisma.banner.findFirst({
    where: { id: bannerId, tenantId: ctx.tenantId },
    select: {
      id: true,
      title: true,
      placement: true,
      ctaLabel: true,
      ctaHref: true,
      desktopImageId: true,
      mobileImageId: true,
      status: true,
      startsAt: true,
      endsAt: true,
      position: true,
    },
  });

  if (!current) {
    throw new AppDomainError("NOT_FOUND", "Banner não encontrado.", 404);
  }

  const data = parsed.data;
  await Promise.all([
    data.desktopImageId !== undefined
      ? assertTenantMediaOptional(ctx.tenantId, data.desktopImageId)
      : Promise.resolve(),
    data.mobileImageId !== undefined
      ? assertTenantMediaOptional(ctx.tenantId, data.mobileImageId)
      : Promise.resolve(),
  ]);

  const nextStartsAt =
    data.startsAt !== undefined
      ? data.startsAt
        ? new Date(data.startsAt)
        : null
      : current.startsAt;
  const nextEndsAt =
    data.endsAt !== undefined ? (data.endsAt ? new Date(data.endsAt) : null) : current.endsAt;

  if (nextStartsAt && nextEndsAt && nextStartsAt >= nextEndsAt) {
    throw new AppDomainError(
      "INVALID_DATE_WINDOW",
      "A data final deve ser posterior à data inicial.",
      400,
    );
  }

  const updated = await prisma.banner.update({
    where: { id: current.id },
    data: {
      title: data.title ?? current.title,
      placement: data.placement ?? current.placement,
      ctaLabel: data.ctaLabel !== undefined ? data.ctaLabel : current.ctaLabel,
      ctaHref: data.ctaHref !== undefined ? data.ctaHref : current.ctaHref,
      desktopImageId:
        data.desktopImageId !== undefined ? data.desktopImageId : current.desktopImageId,
      mobileImageId: data.mobileImageId !== undefined ? data.mobileImageId : current.mobileImageId,
      status: data.status ?? current.status,
      startsAt: nextStartsAt,
      endsAt: nextEndsAt,
      position: data.position ?? current.position,
    },
    select: {
      id: true,
      title: true,
      placement: true,
      ctaLabel: true,
      ctaHref: true,
      desktopImageId: true,
      mobileImageId: true,
      status: true,
      startsAt: true,
      endsAt: true,
      position: true,
    },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "banners.update",
    resource: "banner",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
    metadata: { status: updated.status },
  });

  return updated;
}

export async function deleteBanner(ctx: AuthContext, bannerId: string, ipAddress?: string | null) {
  const existing = await prisma.banner.findFirst({
    where: { id: bannerId, tenantId: ctx.tenantId },
    select: { id: true, title: true },
  });
  if (!existing) {
    throw new AppDomainError("NOT_FOUND", "Banner não encontrado.", 404);
  }

  await prisma.banner.delete({ where: { id: existing.id } });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "banners.delete",
    resource: "banner",
    resourceId: existing.id,
    ipAddress: ipAddress ?? null,
    metadata: { title: existing.title },
  });

  return { deleted: true, id: existing.id };
}

/**
 * Public query: returns only PUBLISHED banners within their active date window for tenantId.
 */
export async function getActiveBanners(tenantId: string, placement?: string, now = new Date()) {
  return prisma.banner.findMany({
    where: {
      tenantId,
      status: ContentStatus.PUBLISHED,
      ...(placement ? { placement } : {}),
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ],
    },
    orderBy: [{ position: "asc" }, { createdAt: "desc" }],
    take: 10,
    select: {
      id: true,
      title: true,
      placement: true,
      ctaLabel: true,
      ctaHref: true,
      desktopImageId: true,
      mobileImageId: true,
    },
  });
}

/**
 * Public query: returns PUBLISHED floating banners (`placement` starting with `floating:`)
 * within their active date window for tenantId.
 */
export async function getActiveFloatingBanners(tenantId: string, now = new Date()) {
  return prisma.banner.findMany({
    where: {
      tenantId,
      status: ContentStatus.PUBLISHED,
      placement: { startsWith: "floating:" },
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ],
    },
    orderBy: [{ position: "asc" }, { createdAt: "desc" }],
    take: 10,
    select: {
      id: true,
      title: true,
      placement: true,
      ctaLabel: true,
      ctaHref: true,
      desktopImageId: true,
      mobileImageId: true,
    },
  });
}

export async function listPromotions(tenantId: string) {
  return prisma.promotion.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      rules: true,
      ctaLabel: true,
      ctaHref: true,
      status: true,
      startsAt: true,
      endsAt: true,
    },
  });
}

export async function createPromotion(
  ctx: AuthContext,
  rawInput: z.input<typeof createPromotionInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = createPromotionInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para promoção.",
      400,
    );
  }

  const data = parsed.data;
  const slug = normalizeSlug(data.slug ?? data.title);
  if (!slug) {
    throw new AppDomainError("INVALID_SLUG", "Slug de promoção inválido.", 400);
  }

  const existing = await prisma.promotion.findUnique({
    where: { tenantId_slug: { tenantId: ctx.tenantId, slug } },
    select: { id: true },
  });
  if (existing) {
    throw new AppDomainError("SLUG_CONFLICT", "Já existe uma promoção com este slug.", 409);
  }

  const { start, end } = parseDateWindow(data.startsAt, data.endsAt);

  const promotion = await prisma.promotion.create({
    data: {
      tenantId: ctx.tenantId,
      title: data.title,
      slug,
      description: data.description ?? null,
      rules: data.rules ?? null,
      ctaLabel: data.ctaLabel ?? null,
      ctaHref: data.ctaHref ?? null,
      status: data.status,
      startsAt: start,
      endsAt: end,
    },
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      startsAt: true,
      endsAt: true,
    },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "promotions.create",
    resource: "promotion",
    resourceId: promotion.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: promotion.slug, status: promotion.status },
  });

  return promotion;
}

export async function updatePromotion(
  ctx: AuthContext,
  promotionId: string,
  rawInput: z.input<typeof updatePromotionInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = updatePromotionInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para promoção.",
      400,
    );
  }

  const current = await prisma.promotion.findFirst({
    where: { id: promotionId, tenantId: ctx.tenantId },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      rules: true,
      ctaLabel: true,
      ctaHref: true,
      status: true,
      startsAt: true,
      endsAt: true,
    },
  });

  if (!current) {
    throw new AppDomainError("NOT_FOUND", "Promoção não encontrada.", 404);
  }

  const data = parsed.data;
  let nextSlug = current.slug;
  if (data.slug !== undefined) {
    nextSlug = normalizeSlug(data.slug);
    if (!nextSlug) {
      throw new AppDomainError("INVALID_SLUG", "Slug de promoção inválido.", 400);
    }
    if (nextSlug !== current.slug) {
      const conflict = await prisma.promotion.findUnique({
        where: { tenantId_slug: { tenantId: ctx.tenantId, slug: nextSlug } },
        select: { id: true },
      });
      if (conflict) {
        throw new AppDomainError("SLUG_CONFLICT", "Já existe uma promoção com este slug.", 409);
      }
    }
  }

  const nextStartsAt =
    data.startsAt !== undefined
      ? data.startsAt
        ? new Date(data.startsAt)
        : null
      : current.startsAt;
  const nextEndsAt =
    data.endsAt !== undefined ? (data.endsAt ? new Date(data.endsAt) : null) : current.endsAt;

  if (nextStartsAt && nextEndsAt && nextStartsAt >= nextEndsAt) {
    throw new AppDomainError(
      "INVALID_DATE_WINDOW",
      "A data final da campanha deve ser posterior à data inicial.",
      400,
    );
  }

  const updated = await prisma.promotion.update({
    where: { id: current.id },
    data: {
      title: data.title ?? current.title,
      slug: nextSlug,
      description: data.description !== undefined ? data.description : current.description,
      rules: data.rules !== undefined ? data.rules : current.rules,
      ctaLabel: data.ctaLabel !== undefined ? data.ctaLabel : current.ctaLabel,
      ctaHref: data.ctaHref !== undefined ? data.ctaHref : current.ctaHref,
      status: data.status ?? current.status,
      startsAt: nextStartsAt,
      endsAt: nextEndsAt,
    },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      rules: true,
      ctaLabel: true,
      ctaHref: true,
      status: true,
      startsAt: true,
      endsAt: true,
    },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "promotions.update",
    resource: "promotion",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
    metadata: { status: updated.status },
  });

  return updated;
}

export async function deletePromotion(
  ctx: AuthContext,
  promotionId: string,
  ipAddress?: string | null,
) {
  const existing = await prisma.promotion.findFirst({
    where: { id: promotionId, tenantId: ctx.tenantId },
    select: { id: true, slug: true },
  });
  if (!existing) {
    throw new AppDomainError("NOT_FOUND", "Promoção não encontrada.", 404);
  }

  await prisma.promotion.delete({ where: { id: existing.id } });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "promotions.delete",
    resource: "promotion",
    resourceId: existing.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: existing.slug },
  });

  return { deleted: true, id: existing.id };
}

/**
 * Public query: returns only PUBLISHED promotions within their active date window for tenantId.
 */
export async function getActivePromotions(tenantId: string, now = new Date()) {
  return prisma.promotion.findMany({
    where: {
      tenantId,
      status: ContentStatus.PUBLISHED,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      rules: true,
      ctaLabel: true,
      ctaHref: true,
      startsAt: true,
      endsAt: true,
    },
  });
}

export async function listProjectCases(tenantId: string) {
  return prisma.projectCase.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      title: true,
      slug: true,
      clientSector: true,
      summary: true,
      bodySanitized: true,
      coverImageId: true,
      status: true,
      publishedAt: true,
    },
  });
}

export async function createProjectCase(
  ctx: AuthContext,
  rawInput: z.input<typeof createProjectCaseInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = createProjectCaseInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para projeto/case.",
      400,
    );
  }

  const data = parsed.data;
  const slug = normalizeSlug(data.slug ?? data.title);
  if (!slug) {
    throw new AppDomainError("INVALID_SLUG", "Slug de projeto inválido.", 400);
  }

  const existing = await prisma.projectCase.findUnique({
    where: { tenantId_slug: { tenantId: ctx.tenantId, slug } },
    select: { id: true },
  });
  if (existing) {
    throw new AppDomainError("SLUG_CONFLICT", "Já existe um projeto/case com este slug.", 409);
  }

  await assertTenantMediaOptional(ctx.tenantId, data.coverImageId);

  const bodySanitized = data.bodyHtml ? sanitizeRichHtml(data.bodyHtml) : null;
  const publishedAt = data.status === ContentStatus.PUBLISHED ? new Date() : null;

  const projectCase = await prisma.projectCase.create({
    data: {
      tenantId: ctx.tenantId,
      title: data.title,
      slug,
      clientSector: data.clientSector ?? null,
      summary: data.summary ?? null,
      bodySanitized,
      coverImageId: data.coverImageId ?? null,
      status: data.status,
      publishedAt,
    },
    select: {
      id: true,
      title: true,
      slug: true,
      clientSector: true,
      summary: true,
      bodySanitized: true,
      coverImageId: true,
      status: true,
      publishedAt: true,
    },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "projects.create",
    resource: "project_case",
    resourceId: projectCase.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: projectCase.slug, status: projectCase.status },
  });

  return projectCase;
}

export async function updateProjectCase(
  ctx: AuthContext,
  projectId: string,
  rawInput: z.input<typeof updateProjectCaseInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = updateProjectCaseInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para projeto/case.",
      400,
    );
  }

  const current = await prisma.projectCase.findFirst({
    where: { id: projectId, tenantId: ctx.tenantId },
    select: {
      id: true,
      title: true,
      slug: true,
      clientSector: true,
      summary: true,
      bodySanitized: true,
      coverImageId: true,
      status: true,
      publishedAt: true,
    },
  });

  if (!current) {
    throw new AppDomainError("NOT_FOUND", "Projeto/case não encontrado.", 404);
  }

  const data = parsed.data;
  let nextSlug = current.slug;
  if (data.slug !== undefined) {
    nextSlug = normalizeSlug(data.slug);
    if (!nextSlug) {
      throw new AppDomainError("INVALID_SLUG", "Slug de projeto inválido.", 400);
    }
    if (nextSlug !== current.slug) {
      const conflict = await prisma.projectCase.findUnique({
        where: { tenantId_slug: { tenantId: ctx.tenantId, slug: nextSlug } },
        select: { id: true },
      });
      if (conflict) {
        throw new AppDomainError("SLUG_CONFLICT", "Já existe um projeto/case com este slug.", 409);
      }
    }
  }

  if (data.coverImageId !== undefined) {
    await assertTenantMediaOptional(ctx.tenantId, data.coverImageId);
  }

  const nextStatus = data.status ?? current.status;
  const nextPublishedAt =
    nextStatus === ContentStatus.PUBLISHED && !current.publishedAt
      ? new Date()
      : current.publishedAt;
  const nextBodySanitized =
    data.bodyHtml !== undefined
      ? data.bodyHtml
        ? sanitizeRichHtml(data.bodyHtml)
        : null
      : current.bodySanitized;

  const updated = await prisma.projectCase.update({
    where: { id: current.id },
    data: {
      title: data.title ?? current.title,
      slug: nextSlug,
      clientSector: data.clientSector !== undefined ? data.clientSector : current.clientSector,
      summary: data.summary !== undefined ? data.summary : current.summary,
      bodySanitized: nextBodySanitized,
      coverImageId: data.coverImageId !== undefined ? data.coverImageId : current.coverImageId,
      status: nextStatus,
      publishedAt: nextPublishedAt,
    },
    select: {
      id: true,
      title: true,
      slug: true,
      clientSector: true,
      summary: true,
      bodySanitized: true,
      coverImageId: true,
      status: true,
      publishedAt: true,
    },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "projects.update",
    resource: "project_case",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
    metadata: { status: updated.status },
  });

  return updated;
}

export async function deleteProjectCase(
  ctx: AuthContext,
  projectId: string,
  ipAddress?: string | null,
) {
  const existing = await prisma.projectCase.findFirst({
    where: { id: projectId, tenantId: ctx.tenantId },
    select: { id: true, slug: true },
  });
  if (!existing) {
    throw new AppDomainError("NOT_FOUND", "Projeto/case não encontrado.", 404);
  }

  await prisma.projectCase.delete({ where: { id: existing.id } });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "projects.delete",
    resource: "project_case",
    resourceId: existing.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: existing.slug },
  });

  return { deleted: true, id: existing.id };
}

export async function getPublishedProjectCases(tenantId: string, limit = 12) {
  const safeLimit = Math.min(Math.max(limit, 1), 24);
  return prisma.projectCase.findMany({
    where: {
      tenantId,
      status: ContentStatus.PUBLISHED,
      publishedAt: { lte: new Date() },
    },
    orderBy: { publishedAt: "desc" },
    take: safeLimit,
    select: {
      id: true,
      title: true,
      slug: true,
      clientSector: true,
      summary: true,
      coverImageId: true,
      publishedAt: true,
    },
  });
}

export async function getPublishedProjectCaseBySlug(tenantId: string, rawSlug: string) {
  const slug = normalizeSlug(rawSlug);
  if (!slug) return null;
  return prisma.projectCase.findFirst({
    where: {
      tenantId,
      slug,
      status: ContentStatus.PUBLISHED,
      publishedAt: { lte: new Date() },
    },
    select: {
      id: true,
      title: true,
      slug: true,
      clientSector: true,
      summary: true,
      bodySanitized: true,
      coverImageId: true,
      publishedAt: true,
      updatedAt: true,
    },
  });
}
