import { afterAll, describe, expect, it } from "vitest";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/security/password";
import {
  changeOwnPassword,
  requestPasswordReset,
  resetPasswordWithToken,
} from "@/modules/auth/password-service";
import type { AuthContext } from "@/modules/auth/types";

const createdUserIds: string[] = [];
const createdTenantIds: string[] = [];

describe("auth password self-service (change & single-use reset token)", () => {
  afterAll(async () => {
    if (createdUserIds.length > 0) {
      await prisma.auditLog.deleteMany({ where: { actorUserId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    if (createdTenantIds.length > 0) {
      await prisma.tenant.deleteMany({ where: { id: { in: createdTenantIds } } });
    }
    await prisma.$disconnect();
  });

  it("changes own password and completes single-use reset token flow", async () => {
    const suffix = Date.now().toString(36);
    const tenant = await prisma.tenant.create({
      data: { name: `PW ${suffix}`, slug: `pw-${suffix}` },
    });
    createdTenantIds.push(tenant.id);
    const user = await prisma.user.create({
      data: {
        email: `pw-${suffix}@moinho.test`,
        name: "Password Tester",
        passwordHash: hashPassword("Initial#2026"),
      },
    });
    createdUserIds.push(user.id);

    const ctx: AuthContext = {
      userId: user.id,
      email: user.email,
      name: user.name,
      isPlatformAdmin: false,
      sessionId: "current-session",
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
      tenantName: tenant.name,
      roleKey: "EDITOR",
      roleName: "Editor",
      permissions: [],
    };

    // Wrong current password rejected
    await expect(
      changeOwnPassword(ctx, { currentPassword: "WrongPassword", newPassword: "NewPass#2026" }),
    ).rejects.toThrow(AppDomainError);

    // Valid password change
    await changeOwnPassword(ctx, {
      currentPassword: "Initial#2026",
      newPassword: "Changed#2026",
    });

    const updated1 = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(verifyPassword("Changed#2026", updated1.passwordHash)).toBe(true);

    // Forgot password -> single-use token
    const req = await requestPasswordReset(user.email, "http://localhost:3000");
    expect(req.sent).toBe(true);
    expect(req.debugToken).toBeTruthy();

    await resetPasswordWithToken({
      token: req.debugToken!,
      newPassword: "ResetFinal#2026",
    });

    const updated2 = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(verifyPassword("ResetFinal#2026", updated2.passwordHash)).toBe(true);

    // Token reuse must be rejected
    await expect(
      resetPasswordWithToken({
        token: req.debugToken!,
        newPassword: "AnotherPass#2026",
      }),
    ).rejects.toThrow(AppDomainError);
  });
});
