import { MembershipStatus, SessionScope, TenantStatus } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/security/password";
import { loginWithPassword } from "@/modules/auth/service";
import type { PlatformAuthContext } from "@/modules/auth/types";
import {
  createBackofficeTenantUser,
  deleteBackofficeTenantUser,
  deleteTenantFromBackoffice,
  enterTenantAsPlatformAdmin,
  exitTenantImpersonation,
  getBackofficeOverview,
  listBackofficeTenantUsers,
  provisionTenantFromBackoffice,
  updateBackofficeTenantUser,
  updateTenantFromBackoffice,
} from "@/modules/backoffice/service";
import { getPublishedPageBySlug } from "@/modules/pages/service";
import { resolveTenantByHost } from "@/modules/tenants/resolve-tenant";

const createdTenantIds: string[] = [];
const createdUserIds: string[] = [];

function makePlatformCtx(userId: string): PlatformAuthContext {
  return {
    userId,
    email: "super@moinho.test",
    name: "Super Admin",
    isPlatformAdmin: true,
    sessionId: `sess-platform-${userId}`,
    scope: "PLATFORM",
    impersonatedTenantId: null,
  };
}

describe("backoffice service (Super Admin provisioning & isolation)", () => {
  afterAll(async () => {
    if (createdTenantIds.length > 0) {
      await prisma.auditLog.deleteMany({
        where: {
          OR: [{ tenantId: { in: createdTenantIds } }, { resourceId: { in: createdTenantIds } }],
        },
      });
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

    const superCtx = makePlatformCtx(superAdminUser.id);
    const normalCtx = {
      userId: normalUser.id,
      email: normalUser.email,
      name: normalUser.name,
      isPlatformAdmin: false,
      sessionId: `sess-normal-${suffix}`,
      tenantId: rootTenant.id,
      tenantSlug: rootTenant.slug,
      tenantName: rootTenant.slug,
      roleKey: "TENANT_ADMIN",
      roleName: "Admin",
      permissions: ["tenants.manage"] as const,
    };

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

    // Super Admin must NOT receive a Membership in the newly provisioned tenant
    const superMembershipCount = await prisma.membership.count({
      where: { userId: superAdminUser.id, tenantId: provisioned.tenant.id },
    });
    expect(superMembershipCount).toBe(0);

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

  it("supports slug updates, tenant user CRUD, temporary PLATFORM_IMPERSONATION with 0 memberships, and safe tenant deletion", async () => {
    const suffix = `${Date.now().toString(36)}-crud`;

    const superAdmin = await prisma.user.create({
      data: {
        email: `super-${suffix}@moinho.test`,
        name: "Super Governanca",
        passwordHash: hashPassword("SuperPass#2026!"),
        isPlatformAdmin: true,
      },
    });
    createdUserIds.push(superAdmin.id);

    const platformSession = await prisma.session.create({
      data: {
        userId: superAdmin.id,
        scope: SessionScope.PLATFORM,
        activeTenantId: null,
        refreshTokenHash: `hash-${suffix}`,
        expiresAt: new Date(Date.now() + 60_000),
      },
    });

    const superCtx: PlatformAuthContext = {
      userId: superAdmin.id,
      email: superAdmin.email,
      name: superAdmin.name,
      isPlatformAdmin: true,
      sessionId: platformSession.id,
      scope: "PLATFORM",
      impersonatedTenantId: null,
    };

    const tenantA = await provisionTenantFromBackoffice(superCtx, {
      name: `Empresa Alpha ${suffix}`,
      slug: `alpha-${suffix}`,
      adminName: "Admin Alpha",
      adminEmail: `alpha-admin-${suffix}@empresa.test`,
      adminPassword: "AlphaPass#2026!",
    });
    const tenantB = await provisionTenantFromBackoffice(superCtx, {
      name: `Empresa Beta ${suffix}`,
      slug: `beta-${suffix}`,
      adminName: "Admin Beta",
      adminEmail: `beta-admin-${suffix}@empresa.test`,
      adminPassword: "BetaPass#2026!",
    });
    createdTenantIds.push(tenantA.tenant.id, tenantB.tenant.id);
    createdUserIds.push(tenantA.adminUser.id, tenantB.adminUser.id);

    // Slug validation: reserved and conflicting slugs fail
    await expect(
      updateTenantFromBackoffice(superCtx, tenantA.tenant.id, { slug: "backoffice" }),
    ).rejects.toThrow(AppDomainError);
    await expect(
      updateTenantFromBackoffice(superCtx, tenantA.tenant.id, { slug: tenantB.tenant.slug }),
    ).rejects.toThrow(AppDomainError);

    // Valid slug, locale & timezone update succeeds
    const renamedSlug = `alpha-novo-${suffix}`;
    const updatedTenant = await updateTenantFromBackoffice(superCtx, tenantA.tenant.id, {
      slug: renamedSlug,
      locale: "en-US",
      timezone: "UTC",
    });
    expect(updatedTenant.slug).toBe(renamedSlug);
    expect(updatedTenant.locale).toBe("en-US");
    expect(updatedTenant.timezone).toBe("UTC");

    // Backoffice Tenant Users CRUD
    const initialUsers = await listBackofficeTenantUsers(superCtx, tenantA.tenant.id);
    expect(initialUsers.memberships).toHaveLength(1);
    const editorRole = initialUsers.roles.find((r) => r.key === "EDITOR");
    expect(editorRole).toBeDefined();

    const createdMember = await createBackofficeTenantUser(superCtx, tenantA.tenant.id, {
      name: "Editor Alpha",
      email: `editor-alpha-${suffix}@empresa.test`,
      password: "EditorPass#2026!",
      roleId: editorRole!.id,
    });
    createdUserIds.push(createdMember.user.id);

    const updatedMember = await updateBackofficeTenantUser(
      superCtx,
      tenantA.tenant.id,
      createdMember.id,
      {
        status: MembershipStatus.SUSPENDED,
        password: "NewEditorPass#2026!",
      },
    );
    expect(updatedMember.status).toBe(MembershipStatus.SUSPENDED);

    // Removing the non-last-admin member works
    await deleteBackofficeTenantUser(superCtx, tenantA.tenant.id, createdMember.id);
    const afterRemove = await listBackofficeTenantUsers(superCtx, tenantA.tenant.id);
    expect(afterRemove.memberships).toHaveLength(1);

    // Temporary impersonation creates 0 Membership rows for Super Admin
    const enterResult = await enterTenantAsPlatformAdmin(superCtx, tenantA.tenant.id);
    expect(enterResult.redirectUrl).toBe(`/${renamedSlug}/admin`);

    const impersonatingSession = await prisma.session.findUnique({
      where: { id: platformSession.id },
      select: { scope: true, activeTenantId: true },
    });
    expect(impersonatingSession?.scope).toBe(SessionScope.PLATFORM_IMPERSONATION);
    expect(impersonatingSession?.activeTenantId).toBe(tenantA.tenant.id);

    const superMembershipCount = await prisma.membership.count({
      where: { userId: superAdmin.id },
    });
    expect(superMembershipCount).toBe(0);

    // Exiting impersonation restores pure PLATFORM session
    const exitResult = await exitTenantImpersonation({
      ...superCtx,
      scope: "PLATFORM_IMPERSONATION",
      impersonatedTenantId: tenantA.tenant.id,
    });
    expect(exitResult.previousTenantId).toBe(tenantA.tenant.id);

    const restoredSession = await prisma.session.findUnique({
      where: { id: platformSession.id },
      select: { scope: true, activeTenantId: true },
    });
    expect(restoredSession?.scope).toBe(SessionScope.PLATFORM);
    expect(restoredSession?.activeTenantId).toBeNull();

    // Deleting tenant requires exact slug confirmation
    await expect(
      deleteTenantFromBackoffice(superCtx, tenantA.tenant.id, { confirmSlug: "wrong-slug" }),
    ).rejects.toThrow(AppDomainError);

    const deleteRes = await deleteTenantFromBackoffice(superCtx, tenantA.tenant.id, {
      confirmSlug: renamedSlug,
    });
    expect(deleteRes.deletedTenantId).toBe(tenantA.tenant.id);

    const deletedTenantRow = await prisma.tenant.findUnique({ where: { id: tenantA.tenant.id } });
    expect(deletedTenantRow).toBeNull();
  });
});
