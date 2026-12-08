import { MediaVisibility } from "@prisma/client";
import { z } from "zod";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { getStorageAdapter } from "@/lib/storage";
import { recordAuditLog } from "@/modules/audit/service";
import type { AuthContext } from "@/modules/auth/types";
import { optimizeUploadedImage } from "@/modules/media/optimize";
import { buildTenantStorageKey, validateUploadBuffer } from "@/modules/media/validation";

const altTextSchema = z.string().trim().max(300).nullable().optional();

/**
 * Validates, stores binary in storage adapter, and records MediaAsset metadata for the active tenant.
 */
export async function uploadMediaAsset(
  ctx: AuthContext,
  input: {
    filename: string;
    buffer: Buffer;
    altText?: string | null;
    visibility?: MediaVisibility;
  },
  ipAddress?: string | null,
) {
  let validated;
  try {
    validated = validateUploadBuffer(input.filename, input.buffer);
  } catch (error) {
    throw new AppDomainError(
      "INVALID_UPLOAD",
      error instanceof Error ? error.message : "Upload inválido.",
      400,
    );
  }

  const parsedAlt = altTextSchema.safeParse(input.altText);
  if (!parsedAlt.success) {
    throw new AppDomainError("VALIDATION_ERROR", "Texto alternativo inválido.", 400);
  }

  const optimized = await optimizeUploadedImage(input.buffer, validated.mimeType);
  const storageKey = buildTenantStorageKey(ctx.tenantId, validated.extension);
  const storage = getStorageAdapter();
  await storage.put(storageKey, optimized.buffer, validated.mimeType);

  try {
    const asset = await prisma.mediaAsset.create({
      data: {
        tenantId: ctx.tenantId,
        storageKey,
        originalFilename: validated.sanitizedOriginalName,
        mimeType: validated.mimeType,
        sizeBytes: optimized.sizeBytes,
        altText: parsedAlt.data ?? null,
        visibility: input.visibility ?? MediaVisibility.PUBLIC,
        uploadedByUserId: ctx.userId,
      },
      select: {
        id: true,
        tenantId: true,
        storageKey: true,
        originalFilename: true,
        mimeType: true,
        sizeBytes: true,
        altText: true,
        visibility: true,
        createdAt: true,
      },
    });

    await recordAuditLog({
      tenantId: ctx.tenantId,
      actorUserId: ctx.userId,
      action: "media.upload",
      resource: "media_asset",
      resourceId: asset.id,
      ipAddress: ipAddress ?? null,
      metadata: { mimeType: asset.mimeType, sizeBytes: asset.sizeBytes },
    });

    return asset;
  } catch (error) {
    await storage.delete(storageKey).catch(() => undefined);
    throw error;
  }
}

export interface ListMediaAssetsOptions {
  limit?: number;
  search?: string;
  type?: "image" | "pdf" | "all";
  visibility?: MediaVisibility;
  cursor?: string;
}

/**
 * Lists media assets belonging strictly to the provided tenantId with optional search/type/visibility filters.
 */
export async function listMediaAssets(
  tenantId: string,
  limitOrOptions: number | ListMediaAssetsOptions = 50,
) {
  const options: ListMediaAssetsOptions =
    typeof limitOrOptions === "number" ? { limit: limitOrOptions } : limitOrOptions;
  const safeLimit = Math.min(Math.max(options.limit ?? 50, 1), 100);
  const search = options.search?.trim();
  const type = options.type ?? "all";

  return prisma.mediaAsset.findMany({
    where: {
      tenantId,
      ...(options.visibility ? { visibility: options.visibility } : {}),
      ...(type === "image"
        ? { mimeType: { startsWith: "image/" } }
        : type === "pdf"
          ? { mimeType: "application/pdf" }
          : {}),
      ...(search
        ? {
            OR: [
              { originalFilename: { contains: search, mode: "insensitive" } },
              { altText: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...(options.cursor ? { cursor: { id: options.cursor }, skip: 1 } : {}),
    take: safeLimit,
    select: {
      id: true,
      originalFilename: true,
      mimeType: true,
      sizeBytes: true,
      altText: true,
      visibility: true,
      createdAt: true,
    },
  });
}

/**
 * Fetches a media asset record strictly scoped by tenantId.
 */
export async function getMediaAssetById(tenantId: string, assetId: string) {
  return prisma.mediaAsset.findFirst({
    where: { id: assetId, tenantId },
    select: {
      id: true,
      tenantId: true,
      storageKey: true,
      originalFilename: true,
      mimeType: true,
      sizeBytes: true,
      altText: true,
      visibility: true,
      createdAt: true,
    },
  });
}

/**
 * Updates alt text metadata for a tenant-owned media asset.
 */
export async function updateMediaAltText(
  ctx: AuthContext,
  assetId: string,
  rawAltText: string | null | undefined,
  ipAddress?: string | null,
  visibility?: MediaVisibility,
) {
  const parsedAlt = rawAltText !== undefined ? altTextSchema.safeParse(rawAltText) : null;
  if (parsedAlt && !parsedAlt.success) {
    throw new AppDomainError("VALIDATION_ERROR", "Texto alternativo inválido.", 400);
  }

  const existing = await prisma.mediaAsset.findFirst({
    where: { id: assetId, tenantId: ctx.tenantId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppDomainError("NOT_FOUND", "Mídia não encontrada.", 404);
  }

  const updated = await prisma.mediaAsset.update({
    where: { id: existing.id },
    data: {
      ...(parsedAlt ? { altText: parsedAlt.data ?? null } : {}),
      ...(visibility ? { visibility } : {}),
    },
    select: {
      id: true,
      originalFilename: true,
      mimeType: true,
      sizeBytes: true,
      altText: true,
      visibility: true,
      createdAt: true,
    },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "media.update",
    resource: "media_asset",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
  });

  return updated;
}

/**
 * Deletes a tenant-owned media asset from database and storage.
 */
export async function deleteMediaAsset(
  ctx: AuthContext,
  assetId: string,
  ipAddress?: string | null,
) {
  const existing = await prisma.mediaAsset.findFirst({
    where: { id: assetId, tenantId: ctx.tenantId },
    select: { id: true, storageKey: true },
  });

  if (!existing) {
    throw new AppDomainError("NOT_FOUND", "Mídia não encontrada.", 404);
  }

  await prisma.mediaAsset.delete({
    where: { id: existing.id },
  });

  await getStorageAdapter().delete(existing.storageKey);

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "media.delete",
    resource: "media_asset",
    resourceId: existing.id,
    ipAddress: ipAddress ?? null,
  });

  return { deleted: true, id: existing.id };
}

/**
 * Checks where a MediaAsset is currently referenced within the tenant before deletion.
 */
export async function getMediaAssetUsage(tenantId: string, assetId: string) {
  const existing = await prisma.mediaAsset.findFirst({
    where: { id: assetId, tenantId },
    select: { id: true },
  });
  if (!existing) {
    throw new AppDomainError("NOT_FOUND", "Mídia não encontrada.", 404);
  }

  const [productImages, productDocuments, articles, projectCases, banners, siteSettings] =
    await Promise.all([
      prisma.productImage.count({ where: { tenantId, mediaAssetId: assetId } }),
      prisma.productDocument.count({ where: { tenantId, mediaAssetId: assetId } }),
      prisma.article.count({ where: { tenantId, coverImageId: assetId } }),
      prisma.projectCase.count({ where: { tenantId, coverImageId: assetId } }),
      prisma.banner.count({
        where: {
          tenantId,
          OR: [{ desktopImageId: assetId }, { mobileImageId: assetId }],
        },
      }),
      prisma.siteSetting.count({ where: { tenantId, logoMediaId: assetId } }),
    ]);

  const totalReferences =
    productImages + productDocuments + articles + projectCases + banners + siteSettings;

  return {
    totalReferences,
    productImages,
    productDocuments,
    articles,
    projectCases,
    banners,
    siteSettings,
  };
}
