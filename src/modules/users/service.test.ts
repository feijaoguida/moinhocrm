import { MembershipStatus } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/security/password";
import type { AuthContext } from "@/modules/auth/types";
import { createTenantUser, listTenantMembers, updateTenantMember } from "@/modules/users/service";

const createdTenantIds: string[] = [];
const createdUserIds: string[] = [];

function makeAdminCtx(userId: string, tenantId: string, slug: string): AuthContext {
  return {
    userId,
    email: `admin@${slug}.test`,
    name: "Tenant Admin",
    isPlatformAdmin: false,
    sessionId: `session-${slug}`,
    tenantId,
    tenantSlug: slug,
    tenantName: slug,
    roleKey: "TENANT_ADMIN",
    roleName: "Administrador",
    permissions: ["users.read", "users.manage"],
  };
}

describe("users service (RBAC, last admin protection, tenant isolation)", () => {
  afterAll(async () => {
    if (createdTenantIds.length > 0) {
      await prisma.auditLog.deleteMany({ where: { tenantId: { in: createdTenantIds } } });
      await prisma.tenant.deleteMany({ where: { id: { in: createdTenantIds } } });
    }
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    await prisma.$disconnect();
  });

  it("creates members, protects the last TENANT_ADMIN, and isolates tenants", async () => {
    const suffix = Date.now().toString(36);
    const tenantA = await prisma.tenant.create({
      data: { name: `Users A ${suffix}`, slug: `users-a-${suffix}` },
    });
    const tenantB = await prisma.tenant.create({
      data: { name: `Users B ${suffix}`, slug: `users-b-${suffix}` },
    });
    createdTenantIds.push(tenantA.id, tenantB.id);

    const [adminRoleA, editorRoleA, adminRoleB] = await Promise.all([
      prisma.role.create({
        data: { tenantId: tenantA.id, key: "TENANT_ADMIN", name: "Admin A", isSystem: true },
      }),
      prisma.role.create({
        data: { tenantId: tenantA.id, key: "EDITOR", name: "Editor A", isSystem: true },
      }),
      prisma.role.create({
        data: { tenantId: tenantB.id, key: "TENANT_ADMIN", name: "Admin B", isSystem: true },
      }),
    ]);

    const adminUser = await prisma.user.create({
      data: {
        email: `admin-${suffix}@moinho.test`,
        name: "Admin Original",
        passwordHash: hashPassword("TestPass#2026"),
      },
    });
    createdUserIds.push(adminUser.id);

    const adminMembership = await prisma.membership.create({
      data: {
        tenantId: tenantA.id,
        userId: adminUser.id,
        roleId: adminRoleA.id,
        status: MembershipStatus.ACTIVE,
      },
    });

    const ctxA = makeAdminCtx(adminUser.id, tenantA.id, tenantA.slug);
    const ctxB = makeAdminCtx(adminUser.id, tenantB.id, tenantB.slug);

    // Cannot deactivate or demote the last active TENANT_ADMIN
    await expect(updateTenantMember(ctxA, adminMembership.id, { isActive: false })).rejects.toThrow(
      AppDomainError,
    );
    await expect(
      updateTenantMember(ctxA, adminMembership.id, { roleId: editorRoleA.id }),
    ).rejects.toThrow(AppDomainError);

    // Cannot assign a role belonging to another tenant
    await expect(
      createTenantUser(ctxA, {
        name: "Cross Role",
        email: `cross-${suffix}@moinho.test`,
        password: "Password#123",
        roleId: adminRoleB.id,
      }),
    ).rejects.toThrow(AppDomainError);

    // Create a second admin in Tenant A
    const secondAdmin = await createTenantUser(ctxA, {
      name: "Segundo Admin",
      email: `admin2-${suffix}@moinho.test`,
      password: "Password#123",
      roleId: adminRoleA.id,
    });
    createdUserIds.push(secondAdmin.user.id);

    // Now demoting the first admin succeeds because another active TENANT_ADMIN exists
    const demoted = await updateTenantMember(ctxA, adminMembership.id, {
      roleId: editorRoleA.id,
    });
    expect(demoted.role.key).toBe("EDITOR");

    // Tenant B cannot see or mutate Tenant A's memberships
    const membersB = await listTenantMembers(tenantB.id);
    expect(membersB).toHaveLength(0);
    await expect(updateTenantMember(ctxB, secondAdmin.id, { isActive: false })).rejects.toThrow(
      AppDomainError,
    );

    // Tenant B cannot hijack an existing user email from Tenant A or a Platform Admin
    await expect(
      createTenantUser(ctxB, {
        name: "Cross Hijack",
        email: secondAdmin.user.email,
        password: "Password#123",
        roleId: adminRoleB.id,
      }),
    ).rejects.toThrow(AppDomainError);

    const platformUser = await prisma.user.create({
      data: {
        email: `platform-${suffix}@moinho.test`,
        name: "Super Platform",
        passwordHash: hashPassword("TestPass#2026"),
        isPlatformAdmin: true,
      },
    });
    createdUserIds.push(platformUser.id);

    await expect(
      createTenantUser(ctxB, {
        name: "Platform Hijack",
        email: platformUser.email,
        password: "Password#123",
        roleId: adminRoleB.id,
      }),
    ).rejects.toThrow(AppDomainError);
  });
});
