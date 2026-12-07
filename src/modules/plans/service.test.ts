import { afterAll, describe, expect, it } from "vitest";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import type { PlatformAuthContext } from "@/modules/auth/types";
import {
  createPlatformPlan,
  deletePlatformPlan,
  listActivePublicPlans,
  updatePlatformPlan,
} from "@/modules/plans/service";

describe("platform plans service", () => {
  const createdKeys: string[] = [];
  const createdAuditIds: string[] = [];
  let tempUserId: string | null = null;

  afterAll(async () => {
    if (createdAuditIds.length > 0) {
      await prisma.auditLog.deleteMany({ where: { id: { in: createdAuditIds } } });
    }
    if (tempUserId) {
      await prisma.auditLog.deleteMany({ where: { actorUserId: tempUserId } });
      await prisma.user.deleteMany({ where: { id: tempUserId } });
    }
    if (createdKeys.length > 0) {
      await prisma.platformPlan.deleteMany({ where: { key: { in: createdKeys } } });
    }
    await prisma.$disconnect();
  });

  it("seeds default plans, creates/updates/deletes custom plans, and blocks deleting plan in use", async () => {
    const adminUser = await prisma.user.create({
      data: {
        name: "Plans Test Admin",
        email: `plans-test-${Date.now().toString(36)}@test.local`,
        passwordHash: "test-hash",
        isPlatformAdmin: true,
      },
      select: { id: true, email: true, name: true },
    });
    tempUserId = adminUser.id;
    const ctx: PlatformAuthContext = {
      userId: adminUser.id,
      email: adminUser.email,
      name: adminUser.name,
      isPlatformAdmin: true,
      sessionId: "test-session",
      scope: "PLATFORM",
      impersonatedTenantId: null,
    };

    const publicPlans = await listActivePublicPlans();
    expect(publicPlans.some((p) => p.key === "starter")).toBe(true);

    const starter = publicPlans.find((p) => p.key === "starter");
    if (starter) {
      await expect(deletePlatformPlan(ctx, starter.id)).rejects.toThrow(AppDomainError);
    }

    const tempKey = `custom-${Date.now().toString(36)}`;
    createdKeys.push(tempKey);

    const beforeAudit = new Date();
    const created = await createPlatformPlan(ctx, {
      key: tempKey,
      name: "Plano Customizado",
      subtitle: "Plano criado para teste automatizado",
      priceLabel: "R$ 490/mês",
      billingCycle: "monthly",
      ctaLabel: "Contratar Custom",
      features: ["Recurso A", "Recurso B"],
      isFeatured: false,
      isActive: true,
      position: 10,
    });

    expect(created.key).toBe(tempKey);
    expect(created.features).toEqual(["Recurso A", "Recurso B"]);

    const updated = await updatePlatformPlan(ctx, created.id, {
      name: "Plano Customizado Editado",
      isFeatured: true,
    });
    expect(updated.name).toBe("Plano Customizado Editado");
    expect(updated.isFeatured).toBe(true);

    const deleted = await deletePlatformPlan(ctx, created.id);
    expect(deleted.deleted).toBe(true);

    const audits = await prisma.auditLog.findMany({
      where: {
        actorUserId: adminUser.id,
        resource: "platform_plan",
        createdAt: { gte: beforeAudit },
      },
      select: { id: true },
    });
    createdAuditIds.push(...audits.map((a) => a.id));
  });
});
