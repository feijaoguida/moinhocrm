import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { resolveTenantByHost } from "@/modules/tenants/resolve-tenant";

const createdTenantIds: string[] = [];

describe("resolveTenantByHost (integration)", () => {
  afterAll(async () => {
    if (createdTenantIds.length > 0) {
      await prisma.tenant.deleteMany({
        where: { id: { in: createdTenantIds } },
      });
    }
    await prisma.$disconnect();
  });

  it("resolves only active and verified domains and isolates tenants", async () => {
    const suffix = Date.now().toString(36);

    const tenantA = await prisma.tenant.create({
      data: {
        name: `Tenant A ${suffix}`,
        slug: `tenant-a-${suffix}`,
        status: "ACTIVE",
        domains: {
          create: [
            {
              hostname: `active-a-${suffix}.test`,
              status: "ACTIVE",
              verifiedAt: new Date(),
              isPrimary: true,
            },
            {
              hostname: `unverified-a-${suffix}.test`,
              status: "ACTIVE",
              verifiedAt: null,
            },
            {
              hostname: `disabled-a-${suffix}.test`,
              status: "DISABLED",
              verifiedAt: new Date(),
            },
          ],
        },
      },
    });
    createdTenantIds.push(tenantA.id);

    const tenantB = await prisma.tenant.create({
      data: {
        name: `Tenant B ${suffix}`,
        slug: `tenant-b-${suffix}`,
        status: "ACTIVE",
        domains: {
          create: {
            hostname: `active-b-${suffix}.test`,
            status: "ACTIVE",
            verifiedAt: new Date(),
            isPrimary: true,
          },
        },
      },
    });
    createdTenantIds.push(tenantB.id);

    const suspendedTenant = await prisma.tenant.create({
      data: {
        name: `Suspended ${suffix}`,
        slug: `suspended-${suffix}`,
        status: "SUSPENDED",
        domains: {
          create: {
            hostname: `suspended-${suffix}.test`,
            status: "ACTIVE",
            verifiedAt: new Date(),
            isPrimary: true,
          },
        },
      },
    });
    createdTenantIds.push(suspendedTenant.id);

    const resolvedA = await resolveTenantByHost(`ACTIVE-A-${suffix}.test:3000`);
    expect(resolvedA).not.toBeNull();
    expect(resolvedA?.tenantId).toBe(tenantA.id);
    expect(resolvedA?.slug).toBe(tenantA.slug);

    const resolvedB = await resolveTenantByHost(`active-b-${suffix}.test`);
    expect(resolvedB).not.toBeNull();
    expect(resolvedB?.tenantId).toBe(tenantB.id);
    expect(resolvedB?.tenantId).not.toBe(tenantA.id);

    await expect(resolveTenantByHost(`unverified-a-${suffix}.test`)).resolves.toBeNull();
    await expect(resolveTenantByHost(`disabled-a-${suffix}.test`)).resolves.toBeNull();
    await expect(resolveTenantByHost(`suspended-${suffix}.test`)).resolves.toBeNull();
    await expect(resolveTenantByHost(`unknown-${suffix}.test`)).resolves.toBeNull();
  });
});
