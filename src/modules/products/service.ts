import { ContentStatus, Prisma } from "@prisma/client";
import { z } from "zod";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { sanitizeRichHtml } from "@/lib/security/sanitize";
import { normalizeSlug } from "@/lib/validation/slug";
import { recordAuditLog } from "@/modules/audit/service";
import type { AuthContext } from "@/modules/auth/types";
import { upsertAutoRedirectInTx } from "@/modules/seo/service";

export const specificationItemSchema = z.object({
  label: z.string().trim().min(1).max(120),
  value: z.string().trim().min(1).max(200),
  unit: z.string().trim().max(40).optional(),
});

export type SpecificationItem = z.infer<typeof specificationItemSchema>;

export const productImageInputSchema = z.object({
  mediaAssetId: z.string().trim().min(1),
  isPrimary: z.boolean().default(false),
  position: z.number().int().min(0).max(999).default(0),
});

export const productDocumentInputSchema = z.object({
  mediaAssetId: z.string().trim().min(1),
  title: z.string().trim().min(1).max(160),
  position: z.number().int().min(0).max(999).default(0),
});

export const createCategoryInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().min(1).max(120).optional(),
  parentId: z.string().trim().min(1).nullable().optional(),
  description: z.string().trim().max(500).nullable().optional(),
  position: z.number().int().min(0).max(9999).default(0),
  seoTitle: z.string().trim().max(160).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
});

export const updateCategoryInputSchema = createCategoryInputSchema.partial();

export const createProductInputSchema = z.object({
  name: z.string().trim().min(1).max(180),
  slug: z.string().trim().min(1).max(180).optional(),
  categoryId: z.string().trim().min(1).nullable().optional(),
  summary: z.string().trim().max(500).nullable().optional(),
  descriptionHtml: z.string().max(100_000).nullable().optional(),
  application: z.string().trim().max(2000).nullable().optional(),
  highlights: z.array(z.string().trim().min(1).max(200)).max(20).optional(),
  specifications: z.array(specificationItemSchema).max(60).optional(),
  images: z.array(productImageInputSchema).max(20).optional(),
  documents: z.array(productDocumentInputSchema).max(20).optional(),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.DRAFT),
  seoTitle: z.string().trim().max(160).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
  robotsIndex: z.boolean().optional(),
  robotsFollow: z.boolean().optional(),
});

export const updateProductInputSchema = createProductInputSchema.partial().extend({
  createRedirectOnSlugChange: z.boolean().optional(),
});

async function validateProductMediaReferences(
  tenantId: string,
  images?: Array<{ mediaAssetId: string }>,
  documents?: Array<{ mediaAssetId: string }>,
) {
  const imageIds = Array.from(new Set((images ?? []).map((item) => item.mediaAssetId)));
  if (imageIds.length > 0) {
    const foundImages = await prisma.mediaAsset.findMany({
      where: { tenantId, id: { in: imageIds } },
      select: { id: true, mimeType: true },
    });
    if (foundImages.length !== imageIds.length) {
      throw new AppDomainError(
        "INVALID_MEDIA",
        "Uma ou mais imagens selecionadas não pertencem a este tenant.",
        400,
      );
    }
    if (foundImages.some((asset) => !asset.mimeType.startsWith("image/"))) {
      throw new AppDomainError(
        "INVALID_MEDIA_TYPE",
        "A galeria do produto aceita apenas arquivos de imagem.",
        400,
      );
    }
  }

  const docIds = Array.from(new Set((documents ?? []).map((item) => item.mediaAssetId)));
  if (docIds.length > 0) {
    const foundDocs = await prisma.mediaAsset.findMany({
      where: { tenantId, id: { in: docIds } },
      select: { id: true, mimeType: true },
    });
    if (foundDocs.length !== docIds.length) {
      throw new AppDomainError(
        "INVALID_MEDIA",
        "Um ou mais documentos selecionados não pertencem a este tenant.",
        400,
      );
    }
    if (foundDocs.some((asset) => asset.mimeType !== "application/pdf")) {
      throw new AppDomainError(
        "INVALID_MEDIA_TYPE",
        "As fichas técnicas do produto devem ser arquivos PDF.",
        400,
      );
    }
  }
}

/**
 * Lists product categories scoped strictly to tenantId.
 */
export async function listCategories(tenantId: string) {
  return prisma.productCategory.findMany({
    where: { tenantId },
    orderBy: [{ position: "asc" }, { name: "asc" }],
    take: 100,
    select: {
      id: true,
      parentId: true,
      name: true,
      slug: true,
      description: true,
      position: true,
      seoTitle: true,
      seoDescription: true,
      _count: {
        select: { products: true, children: true },
      },
    },
  });
}

/**
 * Creates a product category within the active tenant.
 */
export async function createCategory(
  ctx: AuthContext,
  rawInput: z.input<typeof createCategoryInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = createCategoryInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para categoria.",
      400,
    );
  }

  const data = parsed.data;
  const slug = normalizeSlug(data.slug ?? data.name);
  if (!slug) {
    throw new AppDomainError("INVALID_SLUG", "Slug de categoria inválido.", 400);
  }

  const existing = await prisma.productCategory.findUnique({
    where: {
      tenantId_slug: {
        tenantId: ctx.tenantId,
        slug,
      },
    },
    select: { id: true },
  });
  if (existing) {
    throw new AppDomainError("SLUG_CONFLICT", "Já existe uma categoria com este slug.", 409);
  }

  if (data.parentId) {
    const parent = await prisma.productCategory.findFirst({
      where: { id: data.parentId, tenantId: ctx.tenantId },
      select: { id: true },
    });
    if (!parent) {
      throw new AppDomainError("INVALID_PARENT", "Categoria pai não encontrada neste tenant.", 400);
    }
  }

  const category = await prisma.productCategory.create({
    data: {
      tenantId: ctx.tenantId,
      parentId: data.parentId ?? null,
      name: data.name,
      slug,
      description: data.description ?? null,
      position: data.position,
      seoTitle: data.seoTitle ?? null,
      seoDescription: data.seoDescription ?? null,
    },
    select: {
      id: true,
      parentId: true,
      name: true,
      slug: true,
      description: true,
      position: true,
      seoTitle: true,
      seoDescription: true,
    },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "categories.create",
    resource: "product_category",
    resourceId: category.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: category.slug },
  });

  return category;
}

/**
 * Updates a product category within the active tenant.
 */
export async function updateCategory(
  ctx: AuthContext,
  categoryId: string,
  rawInput: z.input<typeof updateCategoryInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = updateCategoryInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para categoria.",
      400,
    );
  }

  const current = await prisma.productCategory.findFirst({
    where: { id: categoryId, tenantId: ctx.tenantId },
    select: {
      id: true,
      parentId: true,
      name: true,
      slug: true,
      description: true,
      position: true,
      seoTitle: true,
      seoDescription: true,
    },
  });
  if (!current) {
    throw new AppDomainError("NOT_FOUND", "Categoria não encontrada.", 404);
  }

  const data = parsed.data;
  const nextSlug = data.slug !== undefined ? normalizeSlug(data.slug) : current.slug;
  if (!nextSlug) {
    throw new AppDomainError("INVALID_SLUG", "Slug de categoria inválido.", 400);
  }

  if (nextSlug !== current.slug) {
    const conflict = await prisma.productCategory.findUnique({
      where: { tenantId_slug: { tenantId: ctx.tenantId, slug: nextSlug } },
      select: { id: true },
    });
    if (conflict && conflict.id !== current.id) {
      throw new AppDomainError("SLUG_CONFLICT", "Já existe outra categoria com este slug.", 409);
    }
  }

  if (data.parentId && data.parentId === current.id) {
    throw new AppDomainError("INVALID_PARENT", "Uma categoria não pode ser pai de si mesma.", 400);
  }

  const updated = await prisma.productCategory.update({
    where: { id: current.id },
    data: {
      name: data.name ?? current.name,
      slug: nextSlug,
      parentId: data.parentId !== undefined ? data.parentId : current.parentId,
      description: data.description !== undefined ? data.description : current.description,
      position: data.position ?? current.position,
      seoTitle: data.seoTitle !== undefined ? data.seoTitle : current.seoTitle,
      seoDescription:
        data.seoDescription !== undefined ? data.seoDescription : current.seoDescription,
    },
    select: {
      id: true,
      parentId: true,
      name: true,
      slug: true,
      description: true,
      position: true,
      seoTitle: true,
      seoDescription: true,
    },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "categories.update",
    resource: "product_category",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: updated.slug },
  });

  return updated;
}

/**
 * Deletes an unused category within the active tenant.
 * Blocks deletion when products or child categories depend on it.
 */
export async function deleteCategory(
  ctx: AuthContext,
  categoryId: string,
  ipAddress?: string | null,
) {
  const category = await prisma.productCategory.findFirst({
    where: { id: categoryId, tenantId: ctx.tenantId },
    select: {
      id: true,
      slug: true,
      _count: {
        select: { products: true, children: true },
      },
    },
  });

  if (!category) {
    throw new AppDomainError("NOT_FOUND", "Categoria não encontrada.", 404);
  }

  if (category._count.products > 0 || category._count.children > 0) {
    throw new AppDomainError(
      "CATEGORY_IN_USE",
      "Não é possível excluir uma categoria vinculada a produtos ou subcategorias.",
      409,
    );
  }

  await prisma.productCategory.delete({
    where: { id: category.id },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "categories.delete",
    resource: "product_category",
    resourceId: category.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: category.slug },
  });

  return { deleted: true, id: category.id };
}

/**
 * Lists products strictly scoped to tenantId.
 */
export async function listProducts(
  tenantId: string,
  options?: { status?: ContentStatus; categoryId?: string; limit?: number; cursor?: string },
) {
  const limit = Math.min(Math.max(options?.limit ?? 50, 1), 100);
  return prisma.product.findMany({
    where: {
      tenantId,
      ...(options?.status ? { status: options.status } : {}),
      ...(options?.categoryId ? { categoryId: options.categoryId } : {}),
    },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    ...(options?.cursor ? { cursor: { id: options.cursor }, skip: 1 } : {}),
    take: limit,
    select: {
      id: true,
      name: true,
      slug: true,
      summary: true,
      descriptionSanitized: true,
      application: true,
      highlights: true,
      status: true,
      publishedAt: true,
      specifications: true,
      seoTitle: true,
      seoDescription: true,
      robotsIndex: true,
      robotsFollow: true,
      updatedAt: true,
      category: {
        select: { id: true, name: true, slug: true },
      },
      images: {
        orderBy: [{ isPrimary: "desc" }, { position: "asc" }],
        select: {
          id: true,
          mediaAssetId: true,
          isPrimary: true,
          position: true,
          mediaAsset: {
            select: { originalFilename: true, altText: true },
          },
        },
      },
      documents: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          mediaAssetId: true,
          title: true,
          position: true,
          mediaAsset: {
            select: { originalFilename: true },
          },
        },
      },
    },
  });
}

/**
 * Creates a product with validated structured technical specs and sanitized description.
 */
export async function createProduct(
  ctx: AuthContext,
  rawInput: z.input<typeof createProductInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = createProductInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para produto.",
      400,
    );
  }

  const data = parsed.data;
  const slug = normalizeSlug(data.slug ?? data.name);
  if (!slug) {
    throw new AppDomainError("INVALID_SLUG", "Slug de produto inválido.", 400);
  }

  const existing = await prisma.product.findUnique({
    where: {
      tenantId_slug: {
        tenantId: ctx.tenantId,
        slug,
      },
    },
    select: { id: true },
  });
  if (existing) {
    throw new AppDomainError("SLUG_CONFLICT", "Já existe um produto com este slug.", 409);
  }

  if (data.categoryId) {
    const category = await prisma.productCategory.findFirst({
      where: { id: data.categoryId, tenantId: ctx.tenantId },
      select: { id: true },
    });
    if (!category) {
      throw new AppDomainError("INVALID_CATEGORY", "Categoria não encontrada neste tenant.", 400);
    }
  }

  await validateProductMediaReferences(ctx.tenantId, data.images, data.documents);

  const descriptionSanitized = data.descriptionHtml ? sanitizeRichHtml(data.descriptionHtml) : null;
  const publishedAt = data.status === ContentStatus.PUBLISHED ? new Date() : null;

  const product = await prisma.$transaction(async (tx) => {
    const created = await tx.product.create({
      data: {
        tenantId: ctx.tenantId,
        categoryId: data.categoryId ?? null,
        name: data.name,
        slug,
        summary: data.summary ?? null,
        descriptionSanitized,
        application: data.application ?? null,
        highlights: (data.highlights ?? []) as Prisma.InputJsonValue,
        specifications: (data.specifications ?? []) as Prisma.InputJsonValue,
        status: data.status,
        publishedAt,
        seoTitle: data.seoTitle ?? null,
        seoDescription: data.seoDescription ?? null,
        robotsIndex: data.robotsIndex ?? true,
        robotsFollow: data.robotsFollow ?? true,
      },
      select: {
        id: true,
        tenantId: true,
        categoryId: true,
        name: true,
        slug: true,
        summary: true,
        descriptionSanitized: true,
        application: true,
        highlights: true,
        specifications: true,
        status: true,
        publishedAt: true,
        seoTitle: true,
        seoDescription: true,
        updatedAt: true,
      },
    });

    if (data.images && data.images.length > 0) {
      await tx.productImage.createMany({
        data: data.images.map((img, idx) => ({
          tenantId: ctx.tenantId,
          productId: created.id,
          mediaAssetId: img.mediaAssetId,
          isPrimary: img.isPrimary,
          position: idx,
        })),
      });
    }

    if (data.documents && data.documents.length > 0) {
      await tx.productDocument.createMany({
        data: data.documents.map((doc, idx) => ({
          tenantId: ctx.tenantId,
          productId: created.id,
          mediaAssetId: doc.mediaAssetId,
          title: doc.title,
          position: idx,
        })),
      });
    }

    return created;
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "products.create",
    resource: "product",
    resourceId: product.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: product.slug, status: product.status },
  });

  return product;
}

/**
 * Updates a product owned by the active tenant.
 */
export async function updateProduct(
  ctx: AuthContext,
  productId: string,
  rawInput: z.input<typeof updateProductInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = updateProductInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError("VALIDATION_ERROR", "Dados inválidos para produto.", 400);
  }

  const current = await prisma.product.findFirst({
    where: { id: productId, tenantId: ctx.tenantId },
    select: {
      id: true,
      categoryId: true,
      name: true,
      slug: true,
      summary: true,
      descriptionSanitized: true,
      application: true,
      highlights: true,
      specifications: true,
      status: true,
      publishedAt: true,
      seoTitle: true,
      seoDescription: true,
      robotsIndex: true,
      robotsFollow: true,
    },
  });

  if (!current) {
    throw new AppDomainError("NOT_FOUND", "Produto não encontrado.", 404);
  }

  const data = parsed.data;
  const nextSlug = data.slug !== undefined ? normalizeSlug(data.slug) : current.slug;
  if (!nextSlug) {
    throw new AppDomainError("INVALID_SLUG", "Slug inválido.", 400);
  }

  if (nextSlug !== current.slug) {
    const conflict = await prisma.product.findUnique({
      where: { tenantId_slug: { tenantId: ctx.tenantId, slug: nextSlug } },
      select: { id: true },
    });
    if (conflict && conflict.id !== current.id) {
      throw new AppDomainError("SLUG_CONFLICT", "Já existe outro produto com este slug.", 409);
    }
  }

  if (data.categoryId) {
    const category = await prisma.productCategory.findFirst({
      where: { id: data.categoryId, tenantId: ctx.tenantId },
      select: { id: true },
    });
    if (!category) {
      throw new AppDomainError("INVALID_CATEGORY", "Categoria não encontrada neste tenant.", 400);
    }
  }

  await validateProductMediaReferences(ctx.tenantId, data.images, data.documents);

  const nextStatus = data.status ?? current.status;
  const nextPublishedAt =
    nextStatus === ContentStatus.PUBLISHED
      ? (current.publishedAt ?? new Date())
      : current.publishedAt;

  const updated = await prisma.$transaction(async (tx) => {
    const nextProduct = await tx.product.update({
      where: { id: current.id },
      data: {
        categoryId: data.categoryId !== undefined ? data.categoryId : current.categoryId,
        name: data.name ?? current.name,
        slug: nextSlug,
        summary: data.summary !== undefined ? data.summary : current.summary,
        descriptionSanitized:
          data.descriptionHtml !== undefined
            ? data.descriptionHtml
              ? sanitizeRichHtml(data.descriptionHtml)
              : null
            : current.descriptionSanitized,
        application: data.application !== undefined ? data.application : current.application,
        highlights:
          data.highlights !== undefined
            ? (data.highlights as Prisma.InputJsonValue)
            : (current.highlights ?? Prisma.JsonNull),
        specifications:
          data.specifications !== undefined
            ? (data.specifications as Prisma.InputJsonValue)
            : (current.specifications ?? Prisma.JsonNull),
        status: nextStatus,
        publishedAt: nextPublishedAt,
        seoTitle: data.seoTitle !== undefined ? data.seoTitle : current.seoTitle,
        seoDescription:
          data.seoDescription !== undefined ? data.seoDescription : current.seoDescription,
        robotsIndex: data.robotsIndex ?? current.robotsIndex,
        robotsFollow: data.robotsFollow ?? current.robotsFollow,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        publishedAt: true,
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
        `/equipamentos/${current.slug}`,
        `/equipamentos/${nextSlug}`,
      );
    }

    if (data.images !== undefined) {
      await tx.productImage.deleteMany({
        where: { productId: current.id, tenantId: ctx.tenantId },
      });
      if (data.images.length > 0) {
        await tx.productImage.createMany({
          data: data.images.map((img, idx) => ({
            tenantId: ctx.tenantId,
            productId: current.id,
            mediaAssetId: img.mediaAssetId,
            isPrimary: img.isPrimary,
            position: idx,
          })),
        });
      }
    }

    if (data.documents !== undefined) {
      await tx.productDocument.deleteMany({
        where: { productId: current.id, tenantId: ctx.tenantId },
      });
      if (data.documents.length > 0) {
        await tx.productDocument.createMany({
          data: data.documents.map((doc, idx) => ({
            tenantId: ctx.tenantId,
            productId: current.id,
            mediaAssetId: doc.mediaAssetId,
            title: doc.title,
            position: idx,
          })),
        });
      }
    }

    return nextProduct;
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "products.update",
    resource: "product",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: updated.slug, status: updated.status },
  });

  return updated;
}

/**
 * Deletes or archives a tenant-owned product.
 */
export async function deleteProduct(
  ctx: AuthContext,
  productId: string,
  ipAddress?: string | null,
) {
  const existing = await prisma.product.findFirst({
    where: { id: productId, tenantId: ctx.tenantId },
    select: { id: true, slug: true, status: true },
  });

  if (!existing) {
    throw new AppDomainError("NOT_FOUND", "Produto não encontrado.", 404);
  }

  if (existing.status === ContentStatus.PUBLISHED) {
    await prisma.product.update({
      where: { id: existing.id },
      data: { status: ContentStatus.ARCHIVED },
    });
    await recordAuditLog({
      tenantId: ctx.tenantId,
      actorUserId: ctx.userId,
      action: "products.archive",
      resource: "product",
      resourceId: existing.id,
      ipAddress: ipAddress ?? null,
    });
    return { deleted: false, archived: true, id: existing.id };
  }

  await prisma.product.delete({ where: { id: existing.id } });
  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "products.delete",
    resource: "product",
    resourceId: existing.id,
    ipAddress: ipAddress ?? null,
  });

  return { deleted: true, archived: false, id: existing.id };
}

/**
 * Public query: lists ONLY published products scoped strictly to tenantId.
 */
export async function getPublishedProducts(
  tenantId: string,
  options?: { categorySlug?: string; limit?: number },
) {
  const limit = Math.min(Math.max(options?.limit ?? 24, 1), 60);
  const categorySlug = options?.categorySlug ? normalizeSlug(options.categorySlug) : undefined;

  return prisma.product.findMany({
    where: {
      tenantId,
      status: ContentStatus.PUBLISHED,
      publishedAt: { lte: new Date() },
      ...(categorySlug ? { category: { slug: categorySlug } } : {}),
    },
    orderBy: [{ publishedAt: "desc" }],
    take: limit,
    select: {
      id: true,
      name: true,
      slug: true,
      summary: true,
      descriptionSanitized: true,
      application: true,
      publishedAt: true,
      updatedAt: true,
      category: {
        select: { id: true, name: true, slug: true },
      },
      images: {
        orderBy: { position: "asc" },
        take: 1,
        select: {
          mediaAssetId: true,
          mediaAsset: { select: { altText: true } },
        },
      },
    },
  });
}

/**
 * Public query: fetches a single published product by slug strictly within tenantId.
 */
export async function getPublishedProductBySlug(tenantId: string, rawSlug: string) {
  const slug = normalizeSlug(rawSlug);
  if (!slug) {
    return null;
  }

  return prisma.product.findFirst({
    where: {
      tenantId,
      slug,
      status: ContentStatus.PUBLISHED,
      publishedAt: { lte: new Date() },
    },
    select: {
      id: true,
      tenantId: true,
      name: true,
      slug: true,
      summary: true,
      descriptionSanitized: true,
      application: true,
      highlights: true,
      specifications: true,
      publishedAt: true,
      updatedAt: true,
      seoTitle: true,
      seoDescription: true,
      robotsIndex: true,
      robotsFollow: true,
      category: {
        select: { id: true, name: true, slug: true },
      },
      images: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          mediaAssetId: true,
          isPrimary: true,
          mediaAsset: { select: { altText: true } },
        },
      },
      documents: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          mediaAssetId: true,
          title: true,
        },
      },
    },
  });
}
