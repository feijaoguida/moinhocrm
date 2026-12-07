import { DomainStatus } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/security/password";
import type { AuthContext } from "@/modules/auth/types";
import {
  createTenantDomain,
  deleteTenantDomain,
  listTenantDomains,
  updateTenantDomain,
  verifyTenantDomain,
} from "@/modules/domains/service";

const createdTenantIds: string[] = [];
const createdUserIds: string[] = [];

function makeCtx(userId: string, tenantId: string, slug: string): AuthContext {
  return {
    userId,
    email: `dom@${slug}.test`,
    name: "Domain Admin",
    isPlatformAdmin: false,
    sessionId: `session-${slug}`,
    tenantId,
    tenantSlug: slug,
    tenantName: slug,
    roleKey: "TENANT_ADMIN",
    roleName: "Admin",
    permissions: ["domains.manage"],
  };
}

describe("domains service (platform root guard, hybrid removal & isolation)", () => {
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

  it("blocks platform root hosts, manages custom domains safely, and isolates tenants", async () => {
    const suffix = Date.now().toString(36);
    const tenantA = await prisma.tenant.create({
      data: { name: `Dom A ${suffix}`, slug: `dom-a-${suffix}` },
    });
    const tenantB = await prisma.tenant.create({
      data: { name: `Dom B ${suffix}`, slug: `dom-b-${suffix}` },
    });
    createdTenantIds.push(tenantA.id, tenantB.id);

    const user = await prisma.user.create({
      data: {
        email: `dom-${suffix}@moinho.test`,
        name: "Dom Admin",
        passwordHash: hashPassword("TestPass#2026"),
      },
    });
    createdUserIds.push(user.id);

    const ctxA = makeCtx(user.id, tenantA.id, tenantA.slug);
    const ctxB = makeCtx(user.id, tenantB.id, tenantB.slug);

    // Platform root hostnames cannot be bound to any tenant
    await expect(createTenantDomain(ctxA, { hostname: "localhost" })).rejects.toMatchObject({
      code: "PLATFORM_ROOT_HOST_RESERVED",
    });
    await expect(
      createTenantDomain(ctxA, { hostname: "moinhocrm.vercel.app" }),
    ).rejects.toMatchObject({
      code: "PLATFORM_ROOT_HOST_RESERVED",
    });

    const primary = await createTenantDomain(ctxA, {
      hostname: `primary-${suffix}.test`,
      isPrimary: true,
      status: DomainStatus.ACTIVE,
    });

    // Hybrid routing keeps tenant accessible via /<slug>, so disabling/deleting even the last custom domain is allowed
    const disabled = await updateTenantDomain(ctxA, primary.id, { status: DomainStatus.DISABLED });
    expect(disabled.status).toBe(DomainStatus.DISABLED);

    await updateTenantDomain(ctxA, primary.id, { status: DomainStatus.ACTIVE });

    // Add second active domain and switch primary
    const secondary = await createTenantDomain(ctxA, {
      hostname: `secondary-${suffix}.test`,
      isPrimary: true,
      status: DomainStatus.ACTIVE,
    });
    expect(secondary.isPrimary).toBe(true);

    // Deleting domains succeeds cleanly
    await deleteTenantDomain(ctxA, primary.id);
    const remaining = await listTenantDomains(tenantA.id);
    expect(remaining).toHaveLength(1);
    expect(remaining[0]?.id).toBe(secondary.id);

    // Tenant B cannot delete Tenant A's domain
    await expect(deleteTenantDomain(ctxB, secondary.id)).rejects.toThrow(AppDomainError);

    // Deleting the last custom domain also succeeds in hybrid routing mode
    await deleteTenantDomain(ctxA, secondary.id);
    expect(await listTenantDomains(tenantA.id)).toHaveLength(0);

    // Custom domains default to PENDING with DNS instructions and become ACTIVE via verifyTenantDomain
    const pendingDomain = await createTenantDomain(ctxB, {
      hostname: `cliente-${suffix}.com.br`,
      isPrimary: true,
    });
    expect(pendingDomain.status).toBe(DomainStatus.PENDING);
    expect(pendingDomain.verifiedAt).toBeNull();
    expect(pendingDomain.verificationJson).toBeTruthy();

    const verifiedResult = await verifyTenantDomain(ctxB, pendingDomain.id);
    expect(verifiedResult.verification.verified).toBe(true);
    expect(verifiedResult.domain.status).toBe(DomainStatus.ACTIVE);
    expect(verifiedResult.domain.verifiedAt).not.toBeNull();

    // Respects allowCustomDomains=false for non-platform admins
    await prisma.tenant.update({
      where: { id: tenantB.id },
      data: { allowCustomDomains: false },
    });
    await expect(
      createTenantDomain(ctxB, { hostname: `blocked-${suffix}.com.br` }),
    ).rejects.toThrow(AppDomainError);
  });
});
