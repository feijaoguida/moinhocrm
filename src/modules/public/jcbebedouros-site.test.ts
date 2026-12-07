import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { getMenuByKey } from "@/modules/menus/service";
import { listPageSections } from "@/modules/page-builder/service";
import { getPublishedPageBySlug } from "@/modules/pages/service";
import { getPublishedProducts, listCategories } from "@/modules/products/service";
import { getTenantSiteSettings } from "@/modules/seo/service";
import { resolveTenantByHost } from "@/modules/tenants/resolve-tenant";
import { resolveProductFallbackImageUrl } from "@/modules/themes/registry";

describe("public jcbebedouros tenant integration", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("resolves jcbebedouros via path and subdomain with aqua-clean theme and published content", async () => {
    const tenantByPath = await resolveTenantByHost("localhost:3000", {
      pathTenantSlug: "jcbebedouros",
    });
    expect(tenantByPath).not.toBeNull();
    expect(tenantByPath?.slug).toBe("jcbebedouros");
    expect(tenantByPath?.basePath).toBe("/jcbebedouros");

    const tenantBySubdomain = await resolveTenantByHost("jcbebedouros.localhost:3000");
    expect(tenantBySubdomain?.tenantId).toBe(tenantByPath?.tenantId);
    expect(tenantBySubdomain?.basePath).toBe("");

    if (!tenantByPath) return;

    const settings = await getTenantSiteSettings(tenantByPath.tenantId);
    expect(settings.themeKey).toBe("aqua-clean");
    expect(settings.brandName).toBe("JC Bebedouros");

    const [home, segmentos, produtos, sobreContato, categories, products, headerMenu, footerMenu] =
      await Promise.all([
        getPublishedPageBySlug(tenantByPath.tenantId, "home"),
        getPublishedPageBySlug(tenantByPath.tenantId, "segmentos"),
        getPublishedPageBySlug(tenantByPath.tenantId, "produtos"),
        getPublishedPageBySlug(tenantByPath.tenantId, "sobre-contato"),
        listCategories(tenantByPath.tenantId),
        getPublishedProducts(tenantByPath.tenantId),
        getMenuByKey(tenantByPath.tenantId, "header"),
        getMenuByKey(tenantByPath.tenantId, "footer"),
      ]);

    expect(home).not.toBeNull();
    expect(segmentos).not.toBeNull();
    expect(produtos).not.toBeNull();
    expect(sobreContato).not.toBeNull();

    if (home) {
      const homeSections = await listPageSections(tenantByPath.tenantId, home.id, {
        onlyVisible: true,
      });
      expect(homeSections.length).toBeGreaterThanOrEqual(8);
    }

    expect(categories).toHaveLength(4);
    expect(products).toHaveLength(4);
    expect(headerMenu?.items).toHaveLength(6);
    expect(footerMenu?.items).toHaveLength(5);

    const moinho = await resolveTenantByHost("localhost:3000", {
      pathTenantSlug: "moinhomaquinas",
    });
    expect(moinho).not.toBeNull();
    expect(moinho?.tenantId).not.toBe(tenantByPath.tenantId);
    if (moinho) {
      const moinhoSettings = await getTenantSiteSettings(moinho.tenantId);
      expect(moinhoSettings.themeKey).toBe("industrial-default");
    }
  });

  it("never resolves /images/moinho/* fallback images for aqua-clean theme", () => {
    for (const slug of [
      "linha-escolar",
      "linha-igrejas",
      "linha-empresas",
      "linha-residencial",
      "outro-modelo",
    ]) {
      const url = resolveProductFallbackImageUrl(slug, "aqua-clean", "jcbebedouros");
      expect(url.startsWith("/images/jcbebedouros/")).toBe(true);
      expect(url.includes("/images/moinho/")).toBe(false);
    }
  });
});
