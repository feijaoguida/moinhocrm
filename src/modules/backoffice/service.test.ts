import { TenantStatus } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/security/password";
import { loginWithPassword } from "@/modules/auth/service";
import type { AuthContext } from "@/modules/auth/types";
import {
  getBackofficeOverview,
  provisionTenantFromBackoffice,
  updateTenantFromBackoffice,
} from "@/modules/backoffice/service";
import { getPublishedPageBySlug } from "@/modules/pages/service";
import { resolveTenantByHost } from "@/modules/tenants/resolve-tenant";

const createdTenantIds: string[] = [];
const createdUserIds: string[] = [];

function makeCtx(params: {
  userId: string;
  tenantId: string;
  slug: string;
  isPlatformAdmin: boolean;
}): AuthContext {
  return {
    userId: params.userId,
    email: `actor-${params.slug}@moinho.test`,
    name: "Actor",
    isPlatformAdmin: params.isPlatformAdmin,
    sessionId: `sess-${params.slug}`,
    tenantId: params.tenantId,
    tenantSlug: params.slug,
    tenantName: params.slug,
    roleKey: "TENANT_ADMIN",
    roleName: "Admin",
    permissions: ["tenants.manage"],
  };
}

describe("backoffice service (Super Admin provisioning & isolation)", () => {
  afterAll(async () => {
    if (createdTenantIds.length > 0) {
      await prisma.auditLog.deleteMany({ where: { tenantId: { in: createdTenantIds } } });
      await prisma.session.deleteMany({ where: { activeTenantId: { in: createdTenantIds } } });
      await prisma.tenant.deleteMany({ where: { id: { in: createdTenantIds } } });
    }
    if (createdUserIds.length > 0) {
      await prisma.session.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    await prisma.$disconnect();
  });

  it("enforces isPlatformAdmin, validates reserved slugs, provisions starter site & admin login, and revokes sessions on suspend", async () => {
    const suffix = Date.now().toString(36);
    const rootTenant = await prisma.tenant.create({
      data: { name: `Platform ${suffix}`, slug: `platform-${suffix}` },
    });
    createdTenantIds.push(rootTenant.id);

    const superAdminUser = await prisma.user.create({
      data: {
        email: `super-${suffix}@moinho.test`,
        name: "Super Admin",
        passwordHash: hashPassword("SuperPass#2026!"),
        isPlatformAdmin: true,
      },
    });
    const normalUser = await prisma.user.create({
      data: {
        email: `normal-${suffix}@moinho.test`,
        name: "Normal Admin",
        passwordHash: hashPassword("NormalPass#2026!"),
        isPlatformAdmin: false,
      },
    });
    createdUserIds.push(superAdminUser.id, normalUser.id);

    const superCtx = makeCtx({
      userId: superAdminUser.id,
      tenantId: rootTenant.id,
      slug: rootTenant.slug,
      isPlatformAdmin: true,
    });
    const normalCtx = makeCtx({
      userId: normalUser.id,
      tenantId: rootTenant.id,
      slug: rootTenant.slug,
      isPlatformAdmin: false,
    });

    // Non-platform-admin is blocked from provisioning or updating tenants
    await expect(
      provisionTenantFromBackoffice(normalCtx, {
        name: "Blocked Tenant",
        adminName: "Blocked",
        adminEmail: `blocked-${suffix}@moinho.test`,
      }),
    ).rejects.toThrow(AppDomainError);

    // Reserved slug rejected
    await expect(
      provisionTenantFromBackoffice(superCtx, {
        name: "Backoffice Fake",
        slug: "backoffice",
        adminName: "Admin",
        adminEmail: `res-${suffix}@moinho.test`,
      }),
    ).rejects.toThrow(AppDomainError);

    // Full provisioning without custom domain (works via path /<slug> and subdomain)
    const clientEmail = `cliente-${suffix}@empresa.test`;
    const provisioned = await provisionTenantFromBackoffice(superCtx, {
      name: `Cliente SaaS ${suffix}`,
      slug: `cliente-${suffix}`,
      adminName: "Gestor Cliente",
      adminEmail: clientEmail,
      adminPassword: "ClientPass#2026!",
      createStarterHome: true,
      allowCustomDomains: true,
    });
    createdTenantIds.push(provisioned.tenant.id);
    createdUserIds.push(provisioned.adminUser.id);

    expect(provisioned.generatedPassword).toBeNull();
    expect(provisioned.accessUrls.pathUrl).toContain(`/cliente-${suffix}`);

    // Starter home page is published and immediately accessible
    const home = await getPublishedPageBySlug(provisioned.tenant.id, "home");
    expect(home).not.toBeNull();
    expect(home?.publishedRevision).not.toBeNull();

    // Initial admin can immediately log into /admin via loginWithPassword
    const loginResult = await loginWithPassword({
      email: clientEmail,
      password: "ClientPass#2026!",
    });
    expect(loginResult.ok).toBe(true);
    if (loginResult.ok) {
      expect(loginResult.context.tenantId).toBe(provisioned.tenant.id);
      expect(loginResult.context.roleKey).toBe("TENANT_ADMIN");
    }

    // Tenant resolves on path mode before suspension
    const resolvedBefore = await resolveTenantByHost("localhost:3000", {
      pathTenantSlug: provisioned.tenant.slug,
    });
    expect(resolvedBefore?.tenantId).toBe(provisioned.tenant.id);

    // Overview includes platform metrics
    const overview = await getBackofficeOverview();
    expect(overview.metrics.tenantsActive).toBeGreaterThanOrEqual(2);

    // Suspending tenant revokes active sessions and blocks both public resolution and login
    await updateTenantFromBackoffice(superCtx, provisioned.tenant.id, {
      status: TenantStatus.SUSPENDED,
    });

    const activeSessionsAfter = await prisma.session.count({
      where: { activeTenantId: provisioned.tenant.id, revokedAt: null },
    });
    expect(activeSessionsAfter).toBe(0);

    const resolvedAfter = await resolveTenantByHost("localhost:3000", {
      pathTenantSlug: provisioned.tenant.slug,
    });
    expect(resolvedAfter).toBeNull();

    const blockedLogin = await loginWithPassword({
      email: clientEmail,
      password: "ClientPass#2026!",
    });
    expect(blockedLogin.ok).toBe(false);
  });
});
