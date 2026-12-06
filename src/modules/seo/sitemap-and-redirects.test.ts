import { ContentStatus } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/security/password";
import type { AuthContext } from "@/modules/auth/types";
import { createPage, setPageStatus, updatePage } from "@/modules/pages/service";
import { createProduct, updateProduct } from "@/modules/products/service";
import { createRedirect, resolveActiveRedirect } from "@/modules/seo/service";
import { buildTenantSitemapEntries, renderSitemapXml } from "@/modules/seo/sitemap";

const createdTenantIds: string[] = [];
const createdUserIds: string[] = [];

function makeCtx(userId: string, tenantId: string, slug: string): AuthContext {
  return {
    userId,
    email: `seo@${slug}.test`,
    name: "SEO Manager",
    isPlatformAdmin: false,
    sessionId: `session-${slug}`,
    tenantId,
    tenantSlug: slug,
    tenantName: slug,
    roleKey: "TENANT_ADMIN",
    roleName: "Admin",
    permissions: ["pages.create", "pages.publish", "products.manage", "seo.manage"],
  };
}

describe("dynamic sitemap and redirects (integration)", () => {
  afterAll(async () => {
    if (createdTenantIds.length > 0) {
      await prisma.auditLog.deleteMany({
        where: { tenantId: { in: createdTenantIds } },
      });
      await prisma.tenant.deleteMany({
        where: { id: { in: createdTenantIds } },
      });
    }
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
    await prisma.$disconnect();
  });

  it("includes only published indexable URLs in tenant sitemap and isolates redirects", async () => {
    const suffix = Date.now().toString(36);
    const tenantA = await prisma.tenant.create({
      data: { name: `SEO A ${suffix}`, slug: `seo-a-${suffix}` },
    });
    const tenantB = await prisma.tenant.create({
      data: { name: `SEO B ${suffix}`, slug: `seo-b-${suffix}` },
    });
    createdTenantIds.push(tenantA.id, tenantB.id);

    const user = await prisma.user.create({
      data: {
        email: `seo-user-${suffix}@moinho.test`,
        name: "SEO User",
        passwordHash: hashPassword("StrongPass#2026"),
      },
    });
    createdUserIds.push(user.id);

    const ctxA = makeCtx(user.id, tenantA.id, tenantA.slug);
    const ctxB = makeCtx(user.id, tenantB.id, tenantB.slug);

    // Tenant A: 1 published indexable page, 1 draft page, 1 published noindex page
    const pubPage = await createPage(ctxA, { title: "Empresa", robotsIndex: true });
    await setPageStatus(ctxA, pubPage.id, { status: ContentStatus.PUBLISHED });

    await createPage(ctxA, { title: "Rascunho Secreto" });

    const noIndexPage = await createPage(ctxA, { title: "Oculta", robotsIndex: false });
    await setPageStatus(ctxA, noIndexPage.id, { status: ContentStatus.PUBLISHED });

    // Tenant A: 1 published product
    await createProduct(ctxA, {
      name: "Misturador M1",
      status: ContentStatus.PUBLISHED,
    });

    // Tenant B: 1 published page (must NOT leak into Tenant A sitemap)
    const pageB = await createPage(ctxB, { title: "Pagina Tenant B" });
    await setPageStatus(ctxB, pageB.id, { status: ContentStatus.PUBLISHED });

    const entriesA = await buildTenantSitemapEntries(tenantA.id, "https://tenanta.test");
    const locsA = entriesA.map((e) => e.loc);

    expect(locsA).toContain("https://tenanta.test/");
    expect(locsA).toContain("https://tenanta.test/empresa");
    expect(locsA).toContain("https://tenanta.test/equipamentos/misturador-m1");
    expect(locsA).not.toContain("https://tenanta.test/rascunho-secreto");
    expect(locsA).not.toContain("https://tenanta.test/oculta");
    expect(locsA).not.toContain("https://tenanta.test/pagina-tenant-b");

    const xml = renderSitemapXml(entriesA);
    expect(xml).toContain("<urlset");
    expect(xml).toContain("https://tenanta.test/empresa");

    // Redirect validation & isolation
    await expect(
      createRedirect(ctxA, { fromPath: "/loop", toPath: "/loop", statusCode: 301 }),
    ).rejects.toThrow(AppDomainError);

    await createRedirect(ctxA, {
      fromPath: "/antiga/",
      toPath: "/empresa",
      statusCode: 301,
    });

    const foundA = await resolveActiveRedirect(tenantA.id, "/antiga");
    expect(foundA).toEqual({ toPath: "/empresa", statusCode: 301 });
    await expect(resolveActiveRedirect(tenantB.id, "/antiga")).resolves.toBeNull();

    // Indirect cycle detection (A -> B -> C -> A)
    await createRedirect(ctxA, { fromPath: "/c1", toPath: "/c2", statusCode: 301 });
    await createRedirect(ctxA, { fromPath: "/c2", toPath: "/c3", statusCode: 301 });
    await expect(
      createRedirect(ctxA, { fromPath: "/c3", toPath: "/c1", statusCode: 301 }),
    ).rejects.toThrow(AppDomainError);

    // Automatic 301 redirect on published page slug change
    await updatePage(ctxA, pubPage.id, { slug: "nossa-empresa" });
    const pageRedirect = await resolveActiveRedirect(tenantA.id, "/empresa");
    expect(pageRedirect).toEqual({ toPath: "/nossa-empresa", statusCode: 301 });

    // Automatic 301 redirect on published product slug change
    const prod = await prisma.product.findUniqueOrThrow({
      where: { tenantId_slug: { tenantId: tenantA.id, slug: "misturador-m1" } },
      select: { id: true },
    });
    await updateProduct(ctxA, prod.id, { slug: "misturador-m1-pro" });
    const prodRedirect = await resolveActiveRedirect(tenantA.id, "/equipamentos/misturador-m1");
    expect(prodRedirect).toEqual({ toPath: "/equipamentos/misturador-m1-pro", statusCode: 301 });
  });
});
