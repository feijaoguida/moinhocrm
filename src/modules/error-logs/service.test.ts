import { ErrorLogLevel } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import type { PlatformAuthContext } from "@/modules/auth/types";
import {
  listErrorLogs,
  recordSystemError,
  recycleErrorLogs,
  redactSensitiveText,
  sanitizeMetadata,
  updateErrorLogResolution,
} from "@/modules/error-logs/service";

describe("error-logs service", () => {
  const createdLogIds: string[] = [];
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
    if (createdLogIds.length > 0) {
      await prisma.systemErrorLog.deleteMany({ where: { id: { in: createdLogIds } } });
    }
    await prisma.$disconnect();
  });

  it("redacts secrets in message and metadata", () => {
    const raw =
      "Failure connecting postgres://user:pass123@db.host:5432/app with Bearer tok_abc123456 and sk-secret1234567890";
    const redacted = redactSensitiveText(raw);
    expect(redacted).not.toContain("pass123");
    expect(redacted).not.toContain("tok_abc123456");
    expect(redacted).not.toContain("sk-secret1234567890");

    const meta = sanitizeMetadata({
      password: "hidden",
      api_key: "xyz",
      route: "/api/test",
    }) as Record<string, unknown>;
    expect(meta.password).toBe("[REDACTED]");
    expect(meta.api_key).toBe("[REDACTED]");
    expect(meta.route).toBe("/api/test");
  });

  it("deduplicates repeated errors, resolves, and recycles resolved logs", async () => {
    const adminUser = await prisma.user.create({
      data: {
        name: "Logs Test Admin",
        email: `logs-test-${Date.now().toString(36)}@test.local`,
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

    const uniqueCode = `ERR_UNIT_${Date.now().toString(36)}`;
    const uniqueMsg = `Test failure ${uniqueCode} postgres://admin:secret@localhost:5432/db`;

    await recordSystemError({
      level: ErrorLogLevel.ERROR,
      source: "unit-test",
      code: uniqueCode,
      message: uniqueMsg,
      path: "/api/unit-test",
      method: "POST",
      statusCode: 500,
    });

    await recordSystemError({
      level: ErrorLogLevel.ERROR,
      source: "unit-test",
      code: uniqueCode,
      message: uniqueMsg,
      path: "/api/unit-test",
      method: "POST",
      statusCode: 500,
    });

    const list = await listErrorLogs({ source: "unit-test", status: "open" });
    const match = list.items.find((item) => item.code === uniqueCode);
    expect(match).toBeDefined();
    expect(match?.occurrences).toBe(2);
    expect(match?.message).not.toContain("secret");

    if (match) {
      createdLogIds.push(match.id);
      const beforeAudit = new Date();
      await updateErrorLogResolution(ctx, match.id, true);

      const openAfterResolve = await listErrorLogs({ source: "unit-test", status: "open" });
      expect(openAfterResolve.items.some((item) => item.id === match.id)).toBe(false);

      const recycled = await recycleErrorLogs({
        mode: "resolved",
        actorUserId: adminUser.id,
      });
      expect(recycled.deletedCount).toBeGreaterThanOrEqual(1);

      const audits = await prisma.auditLog.findMany({
        where: {
          actorUserId: adminUser.id,
          resource: "system_error_log",
          createdAt: { gte: beforeAudit },
        },
        select: { id: true },
      });
      createdAuditIds.push(...audits.map((a) => a.id));
    }
  });
});
