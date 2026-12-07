import { afterAll, describe, expect, it } from "vitest";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import type { PlatformAuthContext } from "@/modules/auth/types";
import {
  buildDefaultPlatformSettingsView,
  getPlatformSettings,
  updatePlatformSettings,
} from "@/modules/platform/service";

describe("platform settings service", () => {
  const createdAuditIds: string[] = [];
  let tempUserId: string | null = null;
  let previousSnapshot: Awaited<ReturnType<typeof prisma.platformSetting.findUnique>> = null;

  afterAll(async () => {
    if (createdAuditIds.length > 0) {
      await prisma.auditLog.deleteMany({ where: { id: { in: createdAuditIds } } });
    }
    if (tempUserId) {
      await prisma.auditLog.deleteMany({ where: { actorUserId: tempUserId } });
      await prisma.user.deleteMany({ where: { id: tempUserId } });
    }
    if (previousSnapshot) {
      await prisma.platformSetting.upsert({
        where: { id: "default" },
        update: {
          brandName: previousSnapshot.brandName,
          tagline: previousSnapshot.tagline,
          themeKey: previousSnapshot.themeKey,
          errorLogRetentionDays: previousSnapshot.errorLogRetentionDays,
          errorLogAutoRecycleEnabled: previousSnapshot.errorLogAutoRecycleEnabled,
          errorLogMaxRows: previousSnapshot.errorLogMaxRows,
        },
        create: {
          id: "default",
          brandName: previousSnapshot.brandName,
          tagline: previousSnapshot.tagline,
          themeKey: previousSnapshot.themeKey,
          errorLogRetentionDays: previousSnapshot.errorLogRetentionDays,
          errorLogAutoRecycleEnabled: previousSnapshot.errorLogAutoRecycleEnabled,
          errorLogMaxRows: previousSnapshot.errorLogMaxRows,
        },
      });
    } else {
      await prisma.platformSetting.deleteMany({ where: { id: "default" } });
    }
    await prisma.$disconnect();
  });

  it("exposes RKSpace defaults in buildDefaultPlatformSettingsView", () => {
    const defaults = buildDefaultPlatformSettingsView();
    expect(defaults.brandName).toBe("RKSpace");
    expect(defaults.themeKey).toBe("rkspace-saas");
    expect(defaults.faviconUrl).toBe("/brand/rkspace-icon.svg");
    expect(defaults.resolvedTokens.primary).toBe("#11182E");
    expect(defaults.resolvedTokens.action).toBe("#2563EB");
  });

  it("updates and reads platform theme and retention settings with strict validation", async () => {
    previousSnapshot = await prisma.platformSetting.findUnique({ where: { id: "default" } });
    const adminUser = await prisma.user.create({
      data: {
        name: "Platform Test Admin",
        email: `platform-test-${Date.now().toString(36)}@test.local`,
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

    await expect(
      updatePlatformSettings(ctx, {
        themeTokens: { primary: "invalid-css" as never },
      }),
    ).rejects.toThrow(AppDomainError);

    const beforeAudit = new Date();
    const updated = await updatePlatformSettings(ctx, {
      brandName: "RKSpace Enterprise",
      themeKey: "aqua-clean",
      themeTokens: {
        primary: "#0B2D6B",
        action: "#005BC0",
        fontPreset: "clean-modern",
      },
      errorLogRetentionDays: 45,
      errorLogAutoRecycleEnabled: false,
      errorLogMaxRows: 8000,
    });

    const audits = await prisma.auditLog.findMany({
      where: {
        actorUserId: adminUser.id,
        action: "backoffice.platform_settings.update",
        createdAt: { gte: beforeAudit },
      },
      select: { id: true },
    });
    createdAuditIds.push(...audits.map((a) => a.id));

    expect(updated.brandName).toBe("RKSpace Enterprise");
    expect(updated.themeKey).toBe("aqua-clean");
    expect(updated.resolvedTokens.primary).toBe("#0B2D6B");
    expect(updated.errorLogRetentionDays).toBe(45);
    expect(updated.errorLogAutoRecycleEnabled).toBe(false);

    const loaded = await getPlatformSettings();
    expect(loaded.brandName).toBe("RKSpace Enterprise");
    expect(loaded.themeCssVars["--theme-action"]).toBe("#005BC0");
  });
});
