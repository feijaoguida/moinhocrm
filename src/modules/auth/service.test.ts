import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/security/password";
import { sanitizeAuditMetadata } from "@/modules/audit/service";
import {
  getAuthContextFromToken,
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
});
