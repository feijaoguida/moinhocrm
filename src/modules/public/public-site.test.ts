import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { listPageSections } from "@/modules/page-builder/service";
import { getPublishedPageBySlug } from "@/modules/pages/service";
import { resolveTenantByHost } from "@/modules/tenants/resolve-tenant";

describe("public moinho site integration", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("resolves localhost to seeded moinho tenant with published home and empresa pages", async () => {
    const tenant = await resolveTenantByHost("localhost:3000");
    expect(tenant).not.toBeNull();
    expect(tenant?.slug).toBe("moinho");

    if (!tenant) return;

    const home = await getPublishedPageBySlug(tenant.tenantId, "home");
    expect(home).not.toBeNull();
    if (home) {
      const sections = await listPageSections(tenant.tenantId, home.id, { onlyVisible: true });
      expect(sections.length).toBeGreaterThanOrEqual(1);
    }

    const empresa = await getPublishedPageBySlug(tenant.tenantId, "empresa");
    expect(empresa).not.toBeNull();
  });
});
