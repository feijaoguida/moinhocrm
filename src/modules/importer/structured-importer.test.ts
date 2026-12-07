import { zipSync, strToU8 } from "fflate";
import { afterAll, describe, expect, it } from "vitest";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import type { PlatformAuthContext } from "@/modules/auth/types";
import { SITE_PACKAGE_TEMPLATE } from "@/modules/importer/manifest";
import {
  executeStructuredSiteImport,
  previewStructuredSiteImport,
} from "@/modules/importer/structured-importer";
import { extractSafeZipEntries } from "@/modules/importer/zip-security";

// Valid 1x1 transparent PNG
const MINIMAL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

describe("structured ZIP site importer", () => {
  const createdTenantIds: string[] = [];
  const createdAuditIds: string[] = [];
  let tempUserId: string | null = null;

  afterAll(async () => {
    if (createdTenantIds.length > 0) {
      await prisma.auditLog.deleteMany({
        where: {
          OR: [{ tenantId: { in: createdTenantIds } }, { resourceId: { in: createdTenantIds } }],
        },
      });
      await prisma.tenant.deleteMany({ where: { id: { in: createdTenantIds } } });
    }
    if (createdAuditIds.length > 0) {
      await prisma.auditLog.deleteMany({ where: { id: { in: createdAuditIds } } });
    }
    if (tempUserId) {
      await prisma.auditLog.deleteMany({ where: { actorUserId: tempUserId } });
      await prisma.user.deleteMany({ where: { id: tempUserId } });
    }
    await prisma.$disconnect();
  });

  it("blocks zip-slip and dangerous extensions", () => {
    const zipEvil = zipSync({
      "../escape.txt": strToU8("bad"),
    });
    expect(() => extractSafeZipEntries(zipEvil)).toThrow(AppDomainError);

    const zipExe = zipSync({
      "site.json": strToU8("{}"),
      "assets/payload.exe": strToU8("mz"),
    });
    expect(() => extractSafeZipEntries(zipExe)).toThrow(AppDomainError);
  });

  it("validates dry-run preview and imports tenant, theme, media, products, and published home", async () => {
    const adminUser = await prisma.user.create({
      data: {
        name: "Importer Test Admin",
        email: `importer-test-${Date.now().toString(36)}@test.local`,
        passwordHash: "test-hash",
        isPlatformAdmin: true,
      },
      select: { id: true, email: true, name: true },
    });
    tempUserId = adminUser.id;
    const ctx: PlatformAuthContext = {
      userId: adminUser.id,
      email: adminUser.email,
      name: adminUser.name,
      isPlatformAdmin: true,
      sessionId: "test-importer-sess",
      scope: "PLATFORM",
      impersonatedTenantId: null,
    };

    const tempSlug = `import-unit-${Date.now().toString(36)}`;
    const manifest = {
      ...SITE_PACKAGE_TEMPLATE,
      tenant: {
        ...SITE_PACKAGE_TEMPLATE.tenant,
        name: "Empresa Importada Unit",
        slug: tempSlug,
      },
      siteSettings: {
        ...SITE_PACKAGE_TEMPLATE.siteSettings,
        brandName: "Marca Importada",
        logoPath: "assets/img/logo-claro.png",
        faviconPath: "assets/img/favicon.png",
      },
    };

    const pngManifest = {
      ...manifest,
      products: manifest.products.map((p) => ({
        ...p,
        imagePaths: ["assets/img/hero.png"],
      })),
      pages: manifest.pages.map((page) => ({
        ...page,
        sections: page.sections.map((sec) =>
          sec.type === "hero"
            ? { ...sec, data: { ...sec.data, imageUrl: "assets/img/hero.png" } }
            : sec,
        ),
      })),
    };

    const validZip = zipSync({
      "wrapper/site.json": strToU8(JSON.stringify(pngManifest, null, 2)),
      "wrapper/assets/img/logo-claro.png": MINIMAL_PNG,
      "wrapper/assets/img/favicon.png": MINIMAL_PNG,
      "wrapper/assets/img/hero.png": MINIMAL_PNG,
    });

    const preview = await previewStructuredSiteImport(validZip, { mode: "create" });
    expect(preview.errors).toEqual([]);
    expect(preview.valid).toBe(true);
    expect(preview.summary.tenantSlug).toBe(tempSlug);
    expect(preview.summary.pagesCount).toBe(1);
    expect(preview.summary.productsCount).toBe(1);

    const executed = await executeStructuredSiteImport(ctx, validZip, {
      mode: "create",
      dryRunConfirmed: true,
    });

    createdTenantIds.push(executed.tenant.id);
    expect(executed.tenant.slug).toBe(tempSlug);
    expect(executed.stats.uploadedAssetsCount).toBe(3);

    const savedSetting = await prisma.siteSetting.findUnique({
      where: { tenantId: executed.tenant.id },
    });
    expect(savedSetting?.brandName).toBe("Marca Importada");
    expect(savedSetting?.themeKey).toBe("aqua-clean");
    expect(savedSetting?.logoMediaId).toBeTruthy();

    const savedHome = await prisma.page.findUnique({
      where: { tenantId_slug: { tenantId: executed.tenant.id, slug: "home" } },
      include: { sections: true },
    });
    expect(savedHome?.status).toBe("PUBLISHED");
    expect(savedHome?.publishedRevisionId).toBeTruthy();
    const heroSection = savedHome?.sections.find((s) => s.type === "hero");
    expect(JSON.stringify(heroSection?.data)).toContain("/api/media/");
  });
});
