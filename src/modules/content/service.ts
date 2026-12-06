import { ContentStatus } from "@prisma/client";
import { z } from "zod";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { sanitizeRichHtml } from "@/lib/security/sanitize";
import { normalizeSlug } from "@/lib/validation/slug";
import { recordAuditLog } from "@/modules/audit/service";
import type { AuthContext } from "@/modules/auth/types";
import { upsertAutoRedirectInTx } from "@/modules/seo/service";

export const createArticleInputSchema = z.object({
  title: z.string().trim().min(1).max(180),
  slug: z.string().trim().min(1).max(180).optional(),
  excerpt: z.string().trim().max(500).nullable().optional(),
  bodyHtml: z.string().min(1).max(100_000),
  categoryId: z.string().trim().min(1).nullable().optional(),
  coverImageId: z.string().trim().min(1).nullable().optional(),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.DRAFT),
  scheduledFor: z.string().datetime().nullable().optional(),
  seoTitle: z.string().trim().max(160).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
  robotsIndex: z.boolean().optional(),
  robotsFollow: z.boolean().optional(),
});

export const updateArticleInputSchema = createArticleInputSchema.partial().extend({
  createRedirectOnSlugChange: z.boolean().optional(),
});

export const createArticleCategoryInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(500).nullable().optional(),
});

export const updateArticleCategoryInputSchema = createArticleCategoryInputSchema.partial();

export async function listArticleCategories(tenantId: string) {
  return prisma.articleCategory.findMany({
    where: { tenantId },
    orderBy: { name: "asc" },
    take: 100,
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      _count: { select: { articles: true } },
    },
  });
}

export async function createArticleCategory(
  ctx: AuthContext,
  rawInput: z.input<typeof createArticleCategoryInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = createArticleCategoryInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para categoria editorial.",
      400,
    );
  }

  const slug = normalizeSlug(parsed.data.slug ?? parsed.data.name);
  if (!slug) {
    throw new AppDomainError("INVALID_SLUG", "Slug inválido para categoria editorial.", 400);
  }

  const existing = await prisma.articleCategory.findUnique({
    where: { tenantId_slug: { tenantId: ctx.tenantId, slug } },
    select: { id: true },
  });
  if (existing) {
    throw new AppDomainError(
      "SLUG_CONFLICT",
      "Já existe uma categoria editorial com este slug.",
      409,
    );
  }

  const category = await prisma.articleCategory.create({
    data: {
      tenantId: ctx.tenantId,
      name: parsed.data.name,
      slug,
      description: parsed.data.description ?? null,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      _count: { select: { articles: true } },
    },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "article_categories.create",
    resource: "article_category",
    resourceId: category.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: category.slug },
  });

  return category;
}

export async function updateArticleCategory(
  ctx: AuthContext,
  categoryId: string,
  rawInput: z.input<typeof updateArticleCategoryInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = updateArticleCategoryInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError("VALIDATION_ERROR", "Dados inválidos para categoria editorial.", 400);
  }

  const current = await prisma.articleCategory.findFirst({
    where: { id: categoryId, tenantId: ctx.tenantId },
    select: { id: true, name: true, slug: true, description: true },
  });
  if (!current) {
    throw new AppDomainError("NOT_FOUND", "Categoria editorial não encontrada.", 404);
  }

  const nextSlug = parsed.data.slug !== undefined ? normalizeSlug(parsed.data.slug) : current.slug;
  if (!nextSlug) {
    throw new AppDomainError("INVALID_SLUG", "Slug inválido.", 400);
  }

  if (nextSlug !== current.slug) {
    const conflict = await prisma.articleCategory.findUnique({
      where: { tenantId_slug: { tenantId: ctx.tenantId, slug: nextSlug } },
      select: { id: true },
    });
    if (conflict && conflict.id !== current.id) {
      throw new AppDomainError(
        "SLUG_CONFLICT",
        "Já existe outra categoria editorial com este slug.",
        409,
      );
    }
  }

  const updated = await prisma.articleCategory.update({
    where: { id: current.id },
    data: {
      name: parsed.data.name ?? current.name,
      slug: nextSlug,
      description:
        parsed.data.description !== undefined ? parsed.data.description : current.description,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      _count: { select: { articles: true } },
    },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "article_categories.update",
    resource: "article_category",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: updated.slug },
  });

  return updated;
}

export async function deleteArticleCategory(
  ctx: AuthContext,
  categoryId: string,
  ipAddress?: string | null,
) {
  const existing = await prisma.articleCategory.findFirst({
    where: { id: categoryId, tenantId: ctx.tenantId },
    select: { id: true, slug: true, _count: { select: { articles: true } } },
  });
  if (!existing) {
    throw new AppDomainError("NOT_FOUND", "Categoria editorial não encontrada.", 404);
  }

  if (existing._count.articles > 0) {
    throw new AppDomainError(
      "CATEGORY_IN_USE",
      "Não é possível excluir uma categoria vinculada a artigos.",
      409,
    );
  }

  await prisma.articleCategory.delete({ where: { id: existing.id } });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "article_categories.delete",
    resource: "article_category",
    resourceId: existing.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: existing.slug },
  });

  return { deleted: true, id: existing.id };
}

/**
 * Lists editorial articles strictly scoped to tenantId.
 */
export async function listArticles(
  tenantId: string,
  options?: { status?: ContentStatus; limit?: number; cursor?: string },
) {
  const limit = Math.min(Math.max(options?.limit ?? 50, 1), 100);
  return prisma.article.findMany({
    where: {
      tenantId,
      ...(options?.status ? { status: options.status } : {}),
    },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    ...(options?.cursor ? { cursor: { id: options.cursor }, skip: 1 } : {}),
    take: limit,
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      bodySanitized: true,
      categoryId: true,
      coverImageId: true,
      status: true,
      publishedAt: true,
      scheduledFor: true,
      seoTitle: true,
      seoDescription: true,
      robotsIndex: true,
      robotsFollow: true,
      createdAt: true,
      updatedAt: true,
      category: {
        select: { id: true, name: true, slug: true },
      },
    },
  });
}

export async function getArticleById(tenantId: string, articleId: string) {
  return prisma.article.findFirst({
    where: { id: articleId, tenantId },
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      bodySanitized: true,
      categoryId: true,
      coverImageId: true,
      status: true,
      publishedAt: true,
      scheduledFor: true,
      seoTitle: true,
      seoDescription: true,
      robotsIndex: true,
      robotsFollow: true,
      createdAt: true,
      updatedAt: true,
      category: {
        select: { id: true, name: true, slug: true },
      },
    },
  });
}

/**
 * Creates a sanitized article scoped to the active tenant.
 */
export async function createArticle(
  ctx: AuthContext,
  rawInput: z.input<typeof createArticleInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = createArticleInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para artigo.",
      400,
    );
  }

  const data = parsed.data;
  const slug = normalizeSlug(data.slug ?? data.title);
  if (!slug) {
    throw new AppDomainError("INVALID_SLUG", "Informe um slug válido para o artigo.", 400);
  }

  const bodySanitized = sanitizeRichHtml(data.bodyHtml);
  if (!bodySanitized) {
    throw new AppDomainError("EMPTY_CONTENT", "O conteúdo do artigo não pode estar vazio.", 400);
  }

  const existing = await prisma.article.findUnique({
    where: {
      tenantId_slug: {
        tenantId: ctx.tenantId,
        slug,
      },
    },
    select: { id: true },
  });
  if (existing) {
    throw new AppDomainError("SLUG_CONFLICT", "Já existe um artigo com este slug.", 409);
  }

  if (data.categoryId) {
    const category = await prisma.articleCategory.findFirst({
      where: { id: data.categoryId, tenantId: ctx.tenantId },
      select: { id: true },
    });
    if (!category) {
      throw new AppDomainError("INVALID_CATEGORY", "Categoria não encontrada neste tenant.", 400);
    }
  }

  if (data.coverImageId) {
    const asset = await prisma.mediaAsset.findFirst({
      where: { id: data.coverImageId, tenantId: ctx.tenantId },
      select: { id: true },
    });
    if (!asset) {
      throw new AppDomainError("INVALID_MEDIA", "Imagem de capa não encontrada neste tenant.", 400);
    }
  }

  let scheduledForDate: Date | null = null;
  if (data.status === ContentStatus.SCHEDULED) {
    if (!data.scheduledFor) {
      throw new AppDomainError(
        "SCHEDULE_REQUIRED",
        "Informe a data futura para agendamento do artigo.",
        400,
      );
    }
    const target = new Date(data.scheduledFor);
    if (Number.isNaN(target.getTime()) || target <= new Date()) {
      throw new AppDomainError(
        "INVALID_SCHEDULE",
        "A data de agendamento do artigo deve estar no futuro.",
        400,
      );
    }
    scheduledForDate = target;
  }

  const publishedAt = data.status === ContentStatus.PUBLISHED ? new Date() : null;

  const article = await prisma.article.create({
    data: {
      tenantId: ctx.tenantId,
      categoryId: data.categoryId ?? null,
      coverImageId: data.coverImageId ?? null,
      title: data.title,
      slug,
      excerpt: data.excerpt ?? null,
      bodySanitized,
      status: data.status,
      publishedAt,
      scheduledFor: scheduledForDate,
      seoTitle: data.seoTitle ?? null,
      seoDescription: data.seoDescription ?? null,
      robotsIndex: data.robotsIndex ?? true,
      robotsFollow: data.robotsFollow ?? true,
      authorUserId: ctx.userId,
    },
    select: {
      id: true,
      tenantId: true,
      title: true,
      slug: true,
      excerpt: true,
      bodySanitized: true,
      status: true,
      publishedAt: true,
      seoTitle: true,
      seoDescription: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "articles.create",
    resource: "article",
    resourceId: article.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: article.slug, status: article.status },
  });

  return article;
}

/**
 * Updates an article owned by the active tenant, re-sanitizing any modified HTML body.
 */
export async function updateArticle(
  ctx: AuthContext,
  articleId: string,
  rawInput: z.input<typeof updateArticleInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = updateArticleInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      "Dados inválidos para atualização do artigo.",
      400,
    );
  }

  const current = await prisma.article.findFirst({
    where: { id: articleId, tenantId: ctx.tenantId },
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      bodySanitized: true,
      categoryId: true,
      coverImageId: true,
      status: true,
      publishedAt: true,
      seoTitle: true,
      seoDescription: true,
      robotsIndex: true,
      robotsFollow: true,
    },
  });

  if (!current) {
    throw new AppDomainError("NOT_FOUND", "Artigo não encontrado.", 404);
  }

  const data = parsed.data;
  const nextSlug = data.slug !== undefined ? normalizeSlug(data.slug) : current.slug;
  if (!nextSlug) {
    throw new AppDomainError("INVALID_SLUG", "Slug inválido.", 400);
  }

  if (nextSlug !== current.slug) {
    const conflict = await prisma.article.findUnique({
      where: {
        tenantId_slug: {
          tenantId: ctx.tenantId,
          slug: nextSlug,
        },
      },
      select: { id: true },
    });
    if (conflict && conflict.id !== current.id) {
      throw new AppDomainError("SLUG_CONFLICT", "Já existe outro artigo com este slug.", 409);
    }
  }

  if (data.categoryId) {
    const category = await prisma.articleCategory.findFirst({
      where: { id: data.categoryId, tenantId: ctx.tenantId },
      select: { id: true },
    });
    if (!category) {
      throw new AppDomainError("INVALID_CATEGORY", "Categoria não encontrada neste tenant.", 400);
    }
  }

  if (data.coverImageId) {
    const asset = await prisma.mediaAsset.findFirst({
      where: { id: data.coverImageId, tenantId: ctx.tenantId },
      select: { id: true },
    });
    if (!asset) {
      throw new AppDomainError("INVALID_MEDIA", "Imagem de capa não encontrada neste tenant.", 400);
    }
  }

  const nextBody =
    data.bodyHtml !== undefined ? sanitizeRichHtml(data.bodyHtml) : current.bodySanitized;
  if (!nextBody) {
    throw new AppDomainError("EMPTY_CONTENT", "O conteúdo do artigo não pode estar vazio.", 400);
  }

  const nextStatus = data.status ?? current.status;
  let nextScheduledFor: Date | null = null;
  let nextPublishedAt = current.publishedAt;

  if (nextStatus === ContentStatus.SCHEDULED) {
    if (!data.scheduledFor) {
      throw new AppDomainError(
        "SCHEDULE_REQUIRED",
        "Informe a data futura para agendamento do artigo.",
        400,
      );
    }
    const targetDate = new Date(data.scheduledFor);
    if (Number.isNaN(targetDate.getTime()) || targetDate <= new Date()) {
      throw new AppDomainError(
        "INVALID_SCHEDULE",
        "A data de agendamento do artigo deve estar no futuro.",
        400,
      );
    }
    nextScheduledFor = targetDate;
  } else if (nextStatus === ContentStatus.PUBLISHED) {
    nextPublishedAt = current.publishedAt ?? new Date();
  }

  const updated = await prisma.$transaction(async (tx) => {
    const nextArticle = await tx.article.update({
      where: { id: current.id },
      data: {
        title: data.title ?? current.title,
        slug: nextSlug,
        excerpt: data.excerpt !== undefined ? data.excerpt : current.excerpt,
        bodySanitized: nextBody,
        categoryId: data.categoryId !== undefined ? data.categoryId : current.categoryId,
        coverImageId: data.coverImageId !== undefined ? data.coverImageId : current.coverImageId,
        status: nextStatus,
        publishedAt: nextPublishedAt,
        scheduledFor: nextScheduledFor,
        seoTitle: data.seoTitle !== undefined ? data.seoTitle : current.seoTitle,
        seoDescription:
          data.seoDescription !== undefined ? data.seoDescription : current.seoDescription,
        robotsIndex: data.robotsIndex ?? current.robotsIndex,
        robotsFollow: data.robotsFollow ?? current.robotsFollow,
      },
      select: {
        id: true,
        tenantId: true,
        title: true,
        slug: true,
        excerpt: true,
        bodySanitized: true,
        categoryId: true,
        coverImageId: true,
        status: true,
        publishedAt: true,
        scheduledFor: true,
        seoTitle: true,
        seoDescription: true,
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
      await upsertAutoRedirectInTx(
        tx,
        ctx.tenantId,
        `/conteudos/${current.slug}`,
        `/conteudos/${nextSlug}`,
      );
    }

    return nextArticle;
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "articles.update",
    resource: "article",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: updated.slug, status: updated.status },
  });

  return updated;
}

export async function deleteArticle(
  ctx: AuthContext,
  articleId: string,
  ipAddress?: string | null,
) {
  const existing = await prisma.article.findFirst({
    where: { id: articleId, tenantId: ctx.tenantId },
    select: { id: true, slug: true },
  });
  if (!existing) {
    throw new AppDomainError("NOT_FOUND", "Artigo não encontrado.", 404);
  }

  await prisma.article.delete({ where: { id: existing.id } });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "articles.delete",
    resource: "article",
    resourceId: existing.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: existing.slug },
  });

  return { deleted: true, id: existing.id };
}

/**
 * Public query: lists published articles for the given tenantId.
 */
export async function getPublishedArticles(tenantId: string, limit = 20) {
  const safeLimit = Math.min(Math.max(limit, 1), 50);
  return prisma.article.findMany({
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
      excerpt: true,
      publishedAt: true,
      updatedAt: true,
      coverImageId: true,
      category: {
        select: { name: true, slug: true },
      },
    },
  });
}

/**
 * Public query: fetches a single published article by slug strictly within tenantId.
 */
export async function getPublishedArticleBySlug(tenantId: string, rawSlug: string) {
  const slug = normalizeSlug(rawSlug);
  if (!slug) {
    return null;
  }

  return prisma.article.findFirst({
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
      excerpt: true,
      bodySanitized: true,
      publishedAt: true,
      updatedAt: true,
      seoTitle: true,
      seoDescription: true,
      robotsIndex: true,
      robotsFollow: true,
      coverImageId: true,
      category: {
        select: { name: true, slug: true },
      },
    },
  });
}
