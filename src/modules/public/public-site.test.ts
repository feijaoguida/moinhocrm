import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { listPageSections } from "@/modules/page-builder/service";
import { getPublishedPageBySlug } from "@/modules/pages/service";
import { resolveTenantByHost } from "@/modules/tenants/resolve-tenant";

describe("public moinhomaquinas site integration", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("keeps platform root free for SaaS landing and resolves moinhomaquinas via path and subdomain", async () => {
    // Platform root host without /<slug> must NOT resolve to a tenant
    await expect(resolveTenantByHost("localhost:3000")).resolves.toBeNull();

    const tenantByPath = await resolveTenantByHost("localhost:3000", {
      pathTenantSlug: "moinhomaquinas",
    });
    expect(tenantByPath).not.toBeNull();
    expect(tenantByPath?.slug).toBe("moinhomaquinas");
    expect(tenantByPath?.basePath).toBe("/moinhomaquinas");

    const tenantBySubdomain = await resolveTenantByHost("moinhomaquinas.localhost:3000");
    expect(tenantBySubdomain?.tenantId).toBe(tenantByPath?.tenantId);
    expect(tenantBySubdomain?.basePath).toBe("");

    if (!tenantByPath) return;

    const home = await getPublishedPageBySlug(tenantByPath.tenantId, "home");
    expect(home).not.toBeNull();
    if (home) {
      const sections = await listPageSections(tenantByPath.tenantId, home.id, {
        onlyVisible: true,
      });
      expect(sections.length).toBeGreaterThanOrEqual(1);
    }

    const empresa = await getPublishedPageBySlug(tenantByPath.tenantId, "empresa");
    expect(empresa).not.toBeNull();
  });
});
