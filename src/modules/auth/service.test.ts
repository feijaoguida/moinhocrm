import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/security/password";
import { sanitizeAuditMetadata } from "@/modules/audit/service";
import {
  getAuthContextFromToken,
  getPlatformAuthContextFromToken,
  loginPlatformAdmin,
  loginWithPassword,
  logoutSession,
  refreshSession,
} from "@/modules/auth/service";

const createdTenantIds: string[] = [];
const createdUserIds: string[] = [];

describe("auth service and audit integration", () => {
  afterAll(async () => {
    if (createdUserIds.length > 0) {
      await prisma.auditLog.deleteMany({
        where: { actorUserId: { in: createdUserIds } },
      });
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
    if (createdTenantIds.length > 0) {
      await prisma.auditLog.deleteMany({
        where: { tenantId: { in: createdTenantIds } },
      });
      await prisma.tenant.deleteMany({
        where: { id: { in: createdTenantIds } },
      });
    }
    await prisma.$disconnect();
  });

  it("handles login, token resolution, refresh rotation, reuse detection, and logout", async () => {
    const suffix = Date.now().toString(36);
    const permission = await prisma.permission.upsert({
      where: { key: "pages.read" },
      update: {},
      create: { key: "pages.read", description: "Visualizar páginas" },
    });

    const tenant = await prisma.tenant.create({
      data: {
        name: `Auth Tenant ${suffix}`,
        slug: `auth-tenant-${suffix}`,
        status: "ACTIVE",
        roles: {
          create: {
            key: "EDITOR",
            name: "Editor",
            isSystem: true,
            rolePermissions: {
              create: {
                permissionId: permission.id,
              },
            },
          },
        },
      },
      include: { roles: true },
    });
    createdTenantIds.push(tenant.id);

    const role = tenant.roles[0];
    const password = "StrongPassword#2026";
    const user = await prisma.user.create({
      data: {
        email: `auth-user-${suffix}@moinho.test`,
        name: "Auth Test User",
        passwordHash: hashPassword(password),
        isActive: true,
        memberships: {
          create: {
            tenantId: tenant.id,
            roleId: role.id,
            status: "ACTIVE",
          },
        },
      },
    });
    createdUserIds.push(user.id);

    // 1. Failed login
    const badLogin = await loginWithPassword({
      email: user.email,
      password: "WrongPassword",
      ipAddress: "127.0.0.1",
    });
    expect(badLogin).toEqual({ ok: false, message: "Credenciais inválidas." });

    // 2. Successful login
    const goodLogin = await loginWithPassword({
      email: user.email,
      password,
      ipAddress: "127.0.0.1",
      userAgent: "vitest",
    });
    expect(goodLogin.ok).toBe(true);
    if (!goodLogin.ok) {
      return;
    }

    expect(goodLogin.context.tenantId).toBe(tenant.id);
    expect(goodLogin.context.permissions).toContain("pages.read");

    // 3. Access token resolves active context
    const resolved = await getAuthContextFromToken(goodLogin.accessToken);
    expect(resolved?.userId).toBe(user.id);
    expect(resolved?.tenantId).toBe(tenant.id);

    // 4. Refresh rotates token
    const rotated = await refreshSession({
      refreshToken: goodLogin.refreshToken,
      ipAddress: "127.0.0.1",
    });
    expect(rotated).not.toBeNull();
    expect(rotated?.refreshToken).not.toBe(goodLogin.refreshToken);

    // 5. Logout revokes session and invalidates access token
    await logoutSession({
      sessionId: goodLogin.context.sessionId,
      actorUserId: user.id,
      tenantId: tenant.id,
      ipAddress: "127.0.0.1",
    });

    await expect(getAuthContextFromToken(goodLogin.accessToken)).resolves.toBeNull();

    // 6. Reuse of revoked refresh token triggers reuse detection audit log
    if (rotated) {
      await expect(
        refreshSession({
          refreshToken: rotated.refreshToken,
          ipAddress: "127.0.0.1",
        }),
      ).resolves.toBeNull();
    }

    const auditActions = await prisma.auditLog.findMany({
      where: { actorUserId: user.id },
      select: { action: true },
    });
    const actionNames = auditActions.map((a) => a.action);
    expect(actionNames).toContain("auth.login_failed");
    expect(actionNames).toContain("auth.login");
    expect(actionNames).toContain("auth.logout");
    expect(actionNames).toContain("auth.refresh_reuse_detected");
  });

  it("redacts sensitive keys in audit metadata", () => {
    const sanitized = sanitizeAuditMetadata({
      password: "secret",
      nested: { apiKey: "123", token: "abc", safeField: "ok" },
    });

    expect(sanitized).toEqual({
      password: "[REDACTED]",
      nested: {
        apiKey: "[REDACTED]",
        token: "[REDACTED]",
        safeField: "ok",
      },
    });
  });

  it("authenticates Platform Super Admin with 0 tenant memberships and isolates PLATFORM session from tenant AuthContext", async () => {
    const suffix = Date.now().toString(36);
    const password = "SuperPlatform#2026!";

    const superAdmin = await prisma.user.create({
      data: {
        email: `platform-only-${suffix}@moinho.test`,
        name: "Platform Only Admin",
        passwordHash: hashPassword(password),
        isActive: true,
        isPlatformAdmin: true,
      },
    });
    const regularUser = await prisma.user.create({
      data: {
        email: `regular-only-${suffix}@moinho.test`,
        name: "Regular User",
        passwordHash: hashPassword(password),
        isActive: true,
        isPlatformAdmin: false,
      },
    });
    createdUserIds.push(superAdmin.id, regularUser.id);

    // Regular user cannot log in as Platform Admin
    const denied = await loginPlatformAdmin({
      email: regularUser.email,
      password,
      ipAddress: "127.0.0.1",
    });
    expect(denied.ok).toBe(false);

    // Super Admin with 0 memberships authenticates in PLATFORM scope
    const okLogin = await loginPlatformAdmin({
      email: superAdmin.email,
      password,
      ipAddress: "127.0.0.1",
    });
    expect(okLogin.ok).toBe(true);
    if (!okLogin.ok) return;

    expect(okLogin.context.scope).toBe("PLATFORM");
    expect(okLogin.context.impersonatedTenantId).toBeNull();

    const platformCtx = await getPlatformAuthContextFromToken(okLogin.accessToken);
    expect(platformCtx?.userId).toBe(superAdmin.id);
    expect(platformCtx?.scope).toBe("PLATFORM");

    // Pure PLATFORM session cannot be used directly as a tenant AuthContext
    await expect(getAuthContextFromToken(okLogin.accessToken)).resolves.toBeNull();
  });

  it("binds tenant login and token resolution strictly to the target tenantId (cross-tenant isolation)", async () => {
    const suffix = Date.now().toString(36);
    const password = "TenantBind#2026!";

    const [tenantA, tenantB] = await Promise.all([
      prisma.tenant.create({
        data: {
          name: `Iso A ${suffix}`,
          slug: `iso-a-${suffix}`,
          status: "ACTIVE",
          roles: { create: { key: "TENANT_ADMIN", name: "Admin", isSystem: true } },
        },
        include: { roles: true },
      }),
      prisma.tenant.create({
        data: {
          name: `Iso B ${suffix}`,
          slug: `iso-b-${suffix}`,
          status: "ACTIVE",
          roles: { create: { key: "TENANT_ADMIN", name: "Admin", isSystem: true } },
        },
        include: { roles: true },
      }),
    ]);
    createdTenantIds.push(tenantA.id, tenantB.id);

    const adminA = await prisma.user.create({
      data: {
        email: `admin-a-${suffix}@empresa.test`,
        name: "Admin A",
        passwordHash: hashPassword(password),
        isActive: true,
        isPlatformAdmin: false,
        memberships: {
          create: {
            tenantId: tenantA.id,
            roleId: tenantA.roles[0].id,
            status: "ACTIVE",
          },
        },
      },
    });
    const superAdmin = await prisma.user.create({
      data: {
        email: `super-block-${suffix}@moinho.test`,
        name: "Super Admin",
        passwordHash: hashPassword(password),
        isActive: true,
        isPlatformAdmin: true,
      },
    });
    createdUserIds.push(adminA.id, superAdmin.id);

    // Super Admin cannot log into tenant loginWithPassword when requiredTenantId is enforced
    const superBlocked = await loginWithPassword({
      email: superAdmin.email,
      password,
      requiredTenantId: tenantA.id,
    });
    expect(superBlocked.ok).toBe(false);

    // Admin A cannot log into Tenant B
    const crossLogin = await loginWithPassword({
      email: adminA.email,
      password,
      requiredTenantId: tenantB.id,
    });
    expect(crossLogin.ok).toBe(false);

    // Admin A logs into Tenant A successfully
    const okA = await loginWithPassword({
      email: adminA.email,
      password,
      requiredTenantId: tenantA.id,
    });
    expect(okA.ok).toBe(true);
    if (!okA.ok) return;

    // Token of Tenant A is rejected when expectedTenantId is Tenant B
    await expect(
      getAuthContextFromToken(okA.accessToken, { expectedTenantId: tenantB.id }),
    ).resolves.toBeNull();
    await expect(
      getAuthContextFromToken(okA.accessToken, { expectedTenantId: tenantA.id }),
    ).resolves.not.toBeNull();
  });
});
