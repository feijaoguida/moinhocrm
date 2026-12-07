import { ContentStatus, ErrorLogLevel, MediaVisibility, Prisma } from "@prisma/client";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { sanitizeRichHtml } from "@/lib/security/sanitize";
import { normalizeSlug } from "@/lib/validation/slug";
import { recordAuditLog } from "@/modules/audit/service";
import type { AuthContext, PlatformAuthContext } from "@/modules/auth/types";
import {
  createScopedBackofficeContext,
  provisionTenantFromBackoffice,
} from "@/modules/backoffice/service";
import { recordSystemError } from "@/modules/error-logs/service";
import {
  type SitePackageManifest,
  sitePackageManifestSchema,
  validateManifestSections,
} from "@/modules/importer/manifest";
import { extractSafeZipEntries } from "@/modules/importer/zip-security";
import { uploadMediaAsset } from "@/modules/media/service";
import { isReservedTenantSlug, type TenantAccessUrls } from "@/modules/tenants/reserved-slugs";

const UPLOADABLE_MEDIA_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".pdf"]);

function isUploadableMediaPath(filePath: string): boolean {
  const dot = filePath.lastIndexOf(".");
  if (dot < 0) return false;
  return UPLOADABLE_MEDIA_EXTS.has(filePath.slice(dot).toLowerCase());
}

function collectRelativeAssetRefs(value: unknown, zipKeys: Set<string>, out: Set<string>): void {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (
      trimmed &&
      (trimmed.startsWith("assets/") || trimmed.startsWith("images/") || zipKeys.has(trimmed))
    ) {
      out.add(trimmed);
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectRelativeAssetRefs(item, zipKeys, out);
    }
    return;
  }
  if (value && typeof value === "object") {
    for (const val of Object.values(value)) {
      collectRelativeAssetRefs(val, zipKeys, out);
    }
  }
}

function rewriteAssetStrings<T>(value: T, urlMap: Map<string, string>): T {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return (urlMap.get(trimmed) ?? value) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => rewriteAssetStrings(item, urlMap)) as unknown as T;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = rewriteAssetStrings(v, urlMap);
    }
    return out as T;
  }
  return value;
}

export interface StructuredImportPreviewResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  summary: {
    mode: "create" | "update";
    tenantSlug: string;
    tenantName: string;
    tenantExists: boolean;
    themeKey: string;
    pagesCount: number;
    sectionsCount: number;
    categoriesCount: number;
    productsCount: number;
    articlesCount: number;
    projectCasesCount: number;
    redirectsCount: number;
    assetsInZipCount: number;
    referencedAssetsCount: number;
    missingAssets: string[];
  };
  normalizedManifest: SitePackageManifest | null;
}

export async function previewStructuredSiteImport(
  zipBuffer: Uint8Array,
  options?: {
    mode?: "create" | "update";
    targetTenantSlug?: string;
    manifestOverride?: unknown;
  },
): Promise<StructuredImportPreviewResult> {
  const mode = options?.mode ?? "create";
  const entries = extractSafeZipEntries(zipBuffer);
  const zipKeys = new Set(entries.keys());
  const errors: string[] = [];
  const warnings: string[] = [];

  let rawManifest: unknown = options?.manifestOverride;
  if (!rawManifest) {
    const siteJsonBytes = entries.get("site.json");
    if (!siteJsonBytes) {
      throw new AppDomainError(
        "MISSING_SITE_JSON",
        'Arquivo "site.json" não encontrado na raiz do pacote .zip.',
        400,
      );
    }
    try {
      rawManifest = JSON.parse(new TextDecoder("utf-8").decode(siteJsonBytes));
    } catch {
      throw new AppDomainError(
        "INVALID_SITE_JSON",
        'O arquivo "site.json" não contém um JSON válido.',
        400,
      );
    }
  }

  const parsed = sitePackageManifestSchema.safeParse(rawManifest);
  if (!parsed.success) {
    for (const issue of parsed.error.issues.slice(0, 15)) {
      errors.push(`${issue.path.join(".") || "manifest"}: ${issue.message}`);
    }
    return {
      valid: false,
      errors,
      warnings,
      summary: {
        mode,
        tenantSlug: "",
        tenantName: "",
        tenantExists: false,
        themeKey: "industrial-default",
        pagesCount: 0,
        sectionsCount: 0,
        categoriesCount: 0,
        productsCount: 0,
        articlesCount: 0,
        projectCasesCount: 0,
        redirectsCount: 0,
        assetsInZipCount: 0,
        referencedAssetsCount: 0,
        missingAssets: [],
      },
      normalizedManifest: null,
    };
  }

  const manifest = parsed.data;
  const effectiveSlug = normalizeSlug(options?.targetTenantSlug || manifest.tenant.slug);
  if (!effectiveSlug || effectiveSlug.length < 2) {
    errors.push("Slug de destino inválido.");
  } else if (isReservedTenantSlug(effectiveSlug)) {
    errors.push(`O slug "${effectiveSlug}" é reservado pela plataforma.`);
  }

  const existingTenant = effectiveSlug
    ? await prisma.tenant.findUnique({
        where: { slug: effectiveSlug },
        select: { id: true, name: true },
      })
    : null;

  if (mode === "create" && existingTenant) {
    errors.push(
      `Já existe um tenant com slug "${effectiveSlug}". Use o modo "Atualizar tenant existente" ou escolha outro slug.`,
    );
  }
  if (mode === "update" && !existingTenant) {
    errors.push(`Tenant com slug "${effectiveSlug}" não encontrado para atualização.`);
  }

  const sectionErrors = validateManifestSections(manifest, zipKeys);
  errors.push(...sectionErrors);

  if (!manifest.pages.some((p) => p.slug === "home")) {
    warnings.push('Nenhuma página possui slug "home"; a página inicial "/" poderá ficar vazia.');
  }

  const referencedAssets = new Set<string>();
  collectRelativeAssetRefs(manifest, zipKeys, referencedAssets);

  const missingAssets: string[] = [];
  for (const refPath of referencedAssets) {
    if (!entries.has(refPath)) {
      missingAssets.push(refPath);
    } else if (!isUploadableMediaPath(refPath)) {
      warnings.push(
        `O asset "${refPath}" não é JPG/PNG/WEBP/PDF e será ignorado no upload para MediaAsset.`,
      );
    }
  }

  if (missingAssets.length > 0) {
    errors.push(`Assets referenciados ausentes no .zip: ${missingAssets.slice(0, 8).join(", ")}`);
  }

  const mediaFilesInZip = Array.from(entries.keys()).filter((k) => isUploadableMediaPath(k));
  const sectionsCount = manifest.pages.reduce((sum, p) => sum + p.sections.length, 0);

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    summary: {
      mode,
      tenantSlug: effectiveSlug,
      tenantName: manifest.tenant.name,
      tenantExists: Boolean(existingTenant),
      themeKey: manifest.theme.themeKey,
      pagesCount: manifest.pages.length,
      sectionsCount,
      categoriesCount: manifest.categories.length,
      productsCount: manifest.products.length,
      articlesCount: manifest.articles.length,
      projectCasesCount: manifest.projectCases.length,
      redirectsCount: manifest.redirects.length,
      assetsInZipCount: mediaFilesInZip.length,
      referencedAssetsCount: referencedAssets.size,
      missingAssets,
    },
    normalizedManifest: {
      ...manifest,
      tenant: {
        ...manifest.tenant,
        slug: effectiveSlug,
      },
    },
  };
}

/**
 * Executes a validated structured site import for a new or existing tenant.
 */
export async function executeStructuredSiteImport(
  ctx: PlatformAuthContext,
  zipBuffer: Uint8Array,
  options: {
    mode: "create" | "update";
    targetTenantSlug?: string;
    dryRunConfirmed: boolean;
    manifestOverride?: unknown;
  },
  ipAddress?: string | null,
) {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }
  if (!options.dryRunConfirmed) {
    throw new AppDomainError(
      "DRY_RUN_REQUIRED",
      "Execute e confirme a pré-visualização (Dry-Run) antes de importar.",
      400,
    );
  }

  const preview = await previewStructuredSiteImport(zipBuffer, {
    mode: options.mode,
    targetTenantSlug: options.targetTenantSlug,
    manifestOverride: options.manifestOverride,
  });

  if (!preview.valid || !preview.normalizedManifest) {
    throw new AppDomainError(
      "IMPORT_VALIDATION_FAILED",
      preview.errors[0] ?? "O pacote falhou na validação de importação.",
      400,
    );
  }

  const manifest = preview.normalizedManifest;
  const entries = extractSafeZipEntries(zipBuffer);
  const warnings = [...preview.warnings];

  let failedTenantId: string | null = null;
  let createdAdmin: { email: string; name: string; isNewUser: boolean } | null = null;
  let generatedPassword: string | null = null;
  let accessUrls: TenantAccessUrls | null = null;

  try {
    let resolvedTenant: { id: string; name: string; slug: string };
    if (options.mode === "create") {
      const provisioned = await provisionTenantFromBackoffice(
        ctx,
        {
          name: manifest.tenant.name,
          slug: manifest.tenant.slug,
          adminName: manifest.tenant.adminName ?? `Administrador ${manifest.tenant.name}`,
          adminEmail:
            manifest.tenant.adminEmail ??
            `admin@${manifest.tenant.slug.replace(/[^a-z0-9-]/g, "")}.local`,
          createStarterHome: false,
          planKey: manifest.tenant.planKey,
          allowCustomDomains: manifest.tenant.allowCustomDomains,
        },
        ipAddress,
      );
      resolvedTenant = provisioned.tenant;
      createdAdmin = provisioned.adminUser;
      generatedPassword = provisioned.generatedPassword;
      accessUrls = provisioned.accessUrls;
    } else {
      const existing = await prisma.tenant.findUnique({
        where: { slug: manifest.tenant.slug },
        select: { id: true, name: true, slug: true },
      });
      if (!existing) {
        throw new AppDomainError("NOT_FOUND", "Tenant de destino não encontrado.", 404);
      }
      resolvedTenant = existing;
    }

    const tenantRow = resolvedTenant;
    failedTenantId = tenantRow.id;
    const scopedCtx: AuthContext = createScopedBackofficeContext(ctx, tenantRow);

    // Upload media assets found in ZIP outside the DB transaction to keep TX short
    const referencedSet = new Set<string>();
    collectRelativeAssetRefs(manifest, new Set(entries.keys()), referencedSet);
    const assetUrlMap = new Map<string, string>();
    const assetIdMap = new Map<string, string>();
    let uploadedAssetsCount = 0;

    for (const [entryPath, bytes] of entries.entries()) {
      if (!isUploadableMediaPath(entryPath)) {
        continue;
      }
      if (
        !entryPath.startsWith("assets/") &&
        !entryPath.startsWith("images/") &&
        !referencedSet.has(entryPath) &&
        entryPath !== manifest.siteSettings.logoPath &&
        entryPath !== manifest.siteSettings.faviconPath
      ) {
        continue;
      }

      const filename = entryPath.split("/").pop() || "asset.png";
      const uploaded = await uploadMediaAsset(
        scopedCtx,
        {
          filename,
          buffer: Buffer.from(bytes),
          altText: manifest.siteSettings.brandName,
          visibility: MediaVisibility.PUBLIC,
        },
        ipAddress,
      );
      assetIdMap.set(entryPath, uploaded.id);
      assetUrlMap.set(entryPath, `/api/media/${uploaded.id}`);
      uploadedAssetsCount += 1;
    }

    const resolvedManifest = rewriteAssetStrings(manifest, assetUrlMap);

    const logoMediaId = manifest.siteSettings.logoPath
      ? (assetIdMap.get(manifest.siteSettings.logoPath) ?? null)
      : null;
    const faviconMediaId = manifest.siteSettings.faviconPath
      ? (assetIdMap.get(manifest.siteSettings.faviconPath) ?? null)
      : null;

    await prisma.$transaction(async (tx) => {
      // 1. Update tenant metadata & site settings + theme tokens
      await tx.tenant.update({
        where: { id: tenantRow.id },
        data: {
          name: resolvedManifest.tenant.name,
          locale: resolvedManifest.tenant.locale,
          timezone: resolvedManifest.tenant.timezone,
          planKey: resolvedManifest.tenant.planKey,
          allowCustomDomains: resolvedManifest.tenant.allowCustomDomains,
        },
      });

      const tokensValue =
        resolvedManifest.theme.themeTokens &&
        Object.keys(resolvedManifest.theme.themeTokens).length > 0
          ? (resolvedManifest.theme.themeTokens as unknown as Prisma.InputJsonValue)
          : Prisma.DbNull;

      await tx.siteSetting.upsert({
        where: { tenantId: tenantRow.id },
        update: {
          brandName: resolvedManifest.siteSettings.brandName,
          tagline: resolvedManifest.siteSettings.tagline ?? null,
          contactEmail: resolvedManifest.siteSettings.contactEmail ?? null,
          contactPhone: resolvedManifest.siteSettings.contactPhone ?? null,
          whatsappNumber: resolvedManifest.siteSettings.whatsappNumber ?? null,
          address: resolvedManifest.siteSettings.address ?? null,
          ...(logoMediaId ? { logoMediaId } : {}),
          ...(faviconMediaId ? { faviconMediaId } : {}),
          ...(resolvedManifest.siteSettings.socialLinks !== undefined
            ? {
                socialLinks: resolvedManifest.siteSettings.socialLinks
                  ? (resolvedManifest.siteSettings.socialLinks as unknown as Prisma.InputJsonValue)
                  : Prisma.DbNull,
              }
            : {}),
          themeKey: resolvedManifest.theme.themeKey,
          themeTokens: tokensValue,
        },
        create: {
          tenantId: tenantRow.id,
          brandName: resolvedManifest.siteSettings.brandName,
          tagline: resolvedManifest.siteSettings.tagline ?? null,
          contactEmail: resolvedManifest.siteSettings.contactEmail ?? null,
          contactPhone: resolvedManifest.siteSettings.contactPhone ?? null,
          whatsappNumber: resolvedManifest.siteSettings.whatsappNumber ?? null,
          address: resolvedManifest.siteSettings.address ?? null,
          logoMediaId,
          faviconMediaId,
          socialLinks: resolvedManifest.siteSettings.socialLinks
            ? (resolvedManifest.siteSettings.socialLinks as unknown as Prisma.InputJsonValue)
            : Prisma.DbNull,
          themeKey: resolvedManifest.theme.themeKey,
          themeTokens: tokensValue,
        },
      });

      // 2. Menus (header & footer)
      const menuSpecs = [
        { key: "header", name: "Navegação Principal", items: resolvedManifest.menus.header },
        { key: "footer", name: "Rodapé", items: resolvedManifest.menus.footer },
      ];
      for (const spec of menuSpecs) {
        if (spec.items.length === 0) continue;
        const menu = await tx.menu.upsert({
          where: { tenantId_key: { tenantId: tenantRow.id, key: spec.key } },
          update: { name: spec.name },
          create: { tenantId: tenantRow.id, key: spec.key, name: spec.name },
          select: { id: true },
        });
        await tx.menuItem.deleteMany({
          where: { tenantId: tenantRow.id, menuId: menu.id },
        });
        await tx.menuItem.createMany({
          data: spec.items.map((item, idx) => ({
            tenantId: tenantRow.id,
            menuId: menu.id,
            label: item.label,
            href: item.href,
            position: idx,
            openInNewTab: item.openInNewTab,
          })),
        });
      }

      // 3. Product Categories
      const categoryIdBySlug = new Map<string, string>();
      for (const cat of resolvedManifest.categories) {
        const catSlug = normalizeSlug(cat.slug);
        if (!catSlug) continue;
        const savedCat = await tx.productCategory.upsert({
          where: { tenantId_slug: { tenantId: tenantRow.id, slug: catSlug } },
          update: {
            name: cat.name,
            description: cat.description ?? null,
            position: cat.position,
          },
          create: {
            tenantId: tenantRow.id,
            name: cat.name,
            slug: catSlug,
            description: cat.description ?? null,
            position: cat.position,
          },
          select: { id: true },
        });
        categoryIdBySlug.set(catSlug, savedCat.id);
      }

      // 4. Products + Images
      for (let pIdx = 0; pIdx < resolvedManifest.products.length; pIdx++) {
        const prod = resolvedManifest.products[pIdx];
        const origProd = manifest.products[pIdx];
        const prodSlug = normalizeSlug(prod.slug);
        if (!prodSlug) continue;

        const categoryId = prod.categorySlug
          ? (categoryIdBySlug.get(normalizeSlug(prod.categorySlug)) ?? null)
          : null;
        const descSanitized = prod.descriptionHtml ? sanitizeRichHtml(prod.descriptionHtml) : null;
        const publishedAt = prod.status === ContentStatus.PUBLISHED ? new Date() : null;

        const savedProd = await tx.product.upsert({
          where: { tenantId_slug: { tenantId: tenantRow.id, slug: prodSlug } },
          update: {
            name: prod.name,
            categoryId,
            summary: prod.summary ?? null,
            descriptionSanitized: descSanitized,
            application: prod.application ?? null,
            highlights: prod.highlights
              ? (prod.highlights as unknown as Prisma.InputJsonValue)
              : Prisma.DbNull,
            specifications: prod.specifications
              ? (prod.specifications as unknown as Prisma.InputJsonValue)
              : Prisma.DbNull,
            status: prod.status,
            ...(publishedAt ? { publishedAt } : {}),
          },
          create: {
            tenantId: tenantRow.id,
            name: prod.name,
            slug: prodSlug,
            categoryId,
            summary: prod.summary ?? null,
            descriptionSanitized: descSanitized,
            application: prod.application ?? null,
            highlights: prod.highlights
              ? (prod.highlights as unknown as Prisma.InputJsonValue)
              : Prisma.DbNull,
            specifications: prod.specifications
              ? (prod.specifications as unknown as Prisma.InputJsonValue)
              : Prisma.DbNull,
            status: prod.status,
            publishedAt,
          },
          select: { id: true },
        });

        const imgIds = origProd.imagePaths
          .map((p) => assetIdMap.get(p))
          .filter((id): id is string => Boolean(id));
        if (imgIds.length > 0) {
          await tx.productImage.deleteMany({
            where: { tenantId: tenantRow.id, productId: savedProd.id },
          });
          await tx.productImage.createMany({
            data: imgIds.map((mediaAssetId, idx) => ({
              tenantId: tenantRow.id,
              productId: savedProd.id,
              mediaAssetId,
              position: idx,
              isPrimary: idx === 0,
            })),
          });
        }
      }

      // 5. Articles
      for (const art of resolvedManifest.articles) {
        const artSlug = normalizeSlug(art.slug);
        if (!artSlug) continue;
        const coverImageId = art.coverImagePath
          ? (assetIdMap.get(art.coverImagePath) ?? null)
          : null;
        await tx.article.upsert({
          where: { tenantId_slug: { tenantId: tenantRow.id, slug: artSlug } },
          update: {
            title: art.title,
            excerpt: art.excerpt ?? null,
            bodySanitized: sanitizeRichHtml(art.bodyHtml),
            coverImageId,
            status: art.status,
            ...(art.status === ContentStatus.PUBLISHED ? { publishedAt: new Date() } : {}),
          },
          create: {
            tenantId: tenantRow.id,
            title: art.title,
            slug: artSlug,
            excerpt: art.excerpt ?? null,
            bodySanitized: sanitizeRichHtml(art.bodyHtml),
            coverImageId,
            status: art.status,
            publishedAt: art.status === ContentStatus.PUBLISHED ? new Date() : null,
            authorUserId: ctx.userId,
          },
        });
      }

      // 6. Project Cases
      for (const pc of resolvedManifest.projectCases) {
        const pcSlug = normalizeSlug(pc.slug);
        if (!pcSlug) continue;
        const coverImageId = pc.coverImagePath ? (assetIdMap.get(pc.coverImagePath) ?? null) : null;
        await tx.projectCase.upsert({
          where: { tenantId_slug: { tenantId: tenantRow.id, slug: pcSlug } },
          update: {
            title: pc.title,
            clientSector: pc.clientSector ?? null,
            summary: pc.summary ?? null,
            bodySanitized: pc.bodyHtml ? sanitizeRichHtml(pc.bodyHtml) : null,
            coverImageId,
            status: pc.status,
            ...(pc.status === ContentStatus.PUBLISHED ? { publishedAt: new Date() } : {}),
          },
          create: {
            tenantId: tenantRow.id,
            title: pc.title,
            slug: pcSlug,
            clientSector: pc.clientSector ?? null,
            summary: pc.summary ?? null,
            bodySanitized: pc.bodyHtml ? sanitizeRichHtml(pc.bodyHtml) : null,
            coverImageId,
            status: pc.status,
            publishedAt: pc.status === ContentStatus.PUBLISHED ? new Date() : null,
          },
        });
      }

      // 7. Pages + PageSections + Published Revision
      for (const page of resolvedManifest.pages) {
        const pageSlug = normalizeSlug(page.slug) || page.slug;
        const isPub = page.status === ContentStatus.PUBLISHED;
        const savedPage = await tx.page.upsert({
          where: { tenantId_slug: { tenantId: tenantRow.id, slug: pageSlug } },
          update: {
            title: page.title,
            summary: page.summary ?? null,
            templateKey: page.templateKey,
            status: page.status,
            seoTitle: page.seoTitle ?? null,
            seoDescription: page.seoDescription ?? null,
            hasUnpublishedChanges: false,
            updatedByUserId: ctx.userId,
            ...(isPub ? { publishedAt: new Date() } : {}),
          },
          create: {
            tenantId: tenantRow.id,
            title: page.title,
            slug: pageSlug,
            summary: page.summary ?? null,
            templateKey: page.templateKey,
            status: page.status,
            publishedAt: isPub ? new Date() : null,
            seoTitle: page.seoTitle ?? null,
            seoDescription: page.seoDescription ?? null,
            hasUnpublishedChanges: false,
            createdByUserId: ctx.userId,
            updatedByUserId: ctx.userId,
          },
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

        await tx.pageSection.deleteMany({
          where: { tenantId: tenantRow.id, pageId: savedPage.id },
        });

        const sectionRows: Array<{
          id: string;
          type: string;
          schemaVersion: number;
          position: number;
          variant: string;
          isVisible: boolean;
          data: unknown;
        }> = [];

        for (let idx = 0; idx < page.sections.length; idx++) {
          const sec = page.sections[idx];
          const createdSection = await tx.pageSection.create({
            data: {
              tenantId: tenantRow.id,
              pageId: savedPage.id,
              type: sec.type,
              schemaVersion: 1,
              position: idx,
              variant: sec.variant,
              isVisible: sec.isVisible,
              data: sec.data as Prisma.InputJsonValue,
            },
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
          sectionRows.push(createdSection);
        }

        if (isPub) {
          const latestRev = await tx.pageRevision.findFirst({
            where: { pageId: savedPage.id },
            orderBy: { version: "desc" },
            select: { version: true },
          });
          const nextVersion = (latestRev?.version ?? 0) + 1;
          const revision = await tx.pageRevision.create({
            data: {
              tenantId: tenantRow.id,
              pageId: savedPage.id,
              version: nextVersion,
              title: savedPage.title,
              slug: savedPage.slug,
              summary: savedPage.summary,
              templateKey: savedPage.templateKey,
              status: ContentStatus.PUBLISHED,
              snapshot: {
                ...savedPage,
                sections: sectionRows,
              } as unknown as Prisma.InputJsonValue,
              createdByUserId: ctx.userId,
            },
            select: { id: true },
          });

          await tx.page.update({
            where: { id: savedPage.id },
            data: { publishedRevisionId: revision.id, hasUnpublishedChanges: false },
          });
        }
      }

      // 8. Redirects (optional)
      for (const red of resolvedManifest.redirects) {
        const fromPath = red.fromPath.startsWith("/") ? red.fromPath : `/${red.fromPath}`;
        await tx.redirect.upsert({
          where: { tenantId_fromPath: { tenantId: tenantRow.id, fromPath } },
          update: { toPath: red.toPath, statusCode: red.statusCode, isActive: true },
          create: {
            tenantId: tenantRow.id,
            fromPath,
            toPath: red.toPath,
            statusCode: red.statusCode,
            isActive: true,
          },
        });
      }
    });

    await recordAuditLog({
      tenantId: tenantRow.id,
      actorUserId: ctx.userId,
      action: "backoffice.importer.execute",
      resource: "tenant",
      resourceId: tenantRow.id,
      ipAddress: ipAddress ?? null,
      metadata: {
        mode: options.mode,
        slug: tenantRow.slug,
        pagesCount: manifest.pages.length,
        productsCount: manifest.products.length,
        uploadedAssetsCount,
      },
    });

    return {
      tenant: tenantRow,
      createdAdmin,
      generatedPassword,
      accessUrls: accessUrls ?? {
        pathUrl: `/${tenantRow.slug}`,
        subdomainUrl: null,
        primaryCustomDomainUrl: null,
      },
      stats: {
        pagesCount: manifest.pages.length,
        categoriesCount: manifest.categories.length,
        productsCount: manifest.products.length,
        articlesCount: manifest.articles.length,
        projectCasesCount: manifest.projectCases.length,
        redirectsCount: manifest.redirects.length,
        uploadedAssetsCount,
      },
      warnings,
    };
  } catch (err) {
    if (!(err instanceof AppDomainError)) {
      void recordSystemError({
        level: ErrorLogLevel.ERROR,
        source: "importer",
        code: "SITE_IMPORT_FAILED",
        tenantId: failedTenantId,
        userId: ctx.userId,
        metadata: { targetSlug: manifest.tenant.slug },
        error: err,
      });
    }
    throw err;
  }
}
