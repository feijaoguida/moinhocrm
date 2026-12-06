import { ContentStatus, LeadStatus } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/security/password";
import type { AuthContext } from "@/modules/auth/types";
import {
  buildLeadsCsv,
  escapeCsvCell,
  listLeads,
  submitPublicLead,
  updateLeadStatus,
} from "@/modules/leads/service";
import { createProduct } from "@/modules/products/service";

const createdTenantIds: string[] = [];
const createdUserIds: string[] = [];

function makeCtx(userId: string, tenantId: string, slug: string): AuthContext {
  return {
    userId,
    email: `leads@${slug}.test`,
    name: "Commercial User",
    isPlatformAdmin: false,
    sessionId: `session-${slug}`,
    tenantId,
    tenantSlug: slug,
    tenantName: slug,
    roleKey: "TENANT_ADMIN",
    roleName: "Admin",
    permissions: ["products.manage", "leads.read", "leads.manage"],
  };
}

describe("leads service (integration)", () => {
  afterAll(async () => {
    if (createdTenantIds.length > 0) {
      await prisma.auditLog.deleteMany({
        where: { tenantId: { in: createdTenantIds } },
      });
      await prisma.tenant.deleteMany({
        where: { id: { in: createdTenantIds } },
      });
    }
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
    await prisma.$disconnect();
  });

  it("links leads to tenant products, rejects cross-tenant productIds, and isolates triage", async () => {
    const suffix = Date.now().toString(36);
    const tenantA = await prisma.tenant.create({
      data: { name: `Lead A ${suffix}`, slug: `lead-a-${suffix}` },
    });
    const tenantB = await prisma.tenant.create({
      data: { name: `Lead B ${suffix}`, slug: `lead-b-${suffix}` },
    });
    createdTenantIds.push(tenantA.id, tenantB.id);

    const user = await prisma.user.create({
      data: {
        email: `lead-user-${suffix}@moinho.test`,
        name: "Lead User",
        passwordHash: hashPassword("StrongPass#2026"),
      },
    });
    createdUserIds.push(user.id);

    const ctxA = makeCtx(user.id, tenantA.id, tenantA.slug);
    const ctxB = makeCtx(user.id, tenantB.id, tenantB.slug);

    const productA = await createProduct(ctxA, {
      name: "Extrusora Industrial",
      status: ContentStatus.PUBLISHED,
    });

    // Missing LGPD consent must fail
    await expect(
      submitPublicLead(tenantA.id, {
        name: "Sem Consentimento",
        email: "sem@empresa.test",
        message: "Quero orçamento sem aceitar LGPD.",
        consentAccepted: false,
      }),
    ).rejects.toThrow(AppDomainError);

    // Cross-tenant product link must fail
    await expect(
      submitPublicLead(tenantB.id, {
        name: "Cliente B",
        email: "cliente@empresa.test",
        message: "Solicito orçamento do equipamento.",
        productId: productA.id,
        consentAccepted: true,
      }),
    ).rejects.toThrow(AppDomainError);

    const leadA = await submitPublicLead(
      tenantA.id,
      {
        name: "Cliente A",
        email: "comprador@industria.test",
        company: "Indústria Exemplo",
        message: "Preciso de cotação técnica.",
        productId: productA.id,
        source: "product-quote",
        originPath: "/equipamentos/extrusora-industrial",
        consentAccepted: true,
      },
      "127.0.0.1",
    );
    expect(leadA.status).toBe(LeadStatus.NEW);

    const leadsA = await listLeads(tenantA.id);
    expect(leadsA).toHaveLength(1);
    expect(leadsA[0]?.product?.id).toBe(productA.id);
    expect(leadsA[0]?.consentAccepted).toBe(true);

    // CSV formula neutralization
    expect(escapeCsvCell("=CMD|' /C calc'!A0")).toBe(`"'=CMD|' /C calc'!A0"`);
    const csv = buildLeadsCsv(leadsA);
    expect(csv).toContain("Cliente A");
    expect(csv).toContain("Extrusora Industrial");

    await expect(listLeads(tenantB.id)).resolves.toHaveLength(0);
    await expect(
      updateLeadStatus(ctxB, leadA.id, { status: LeadStatus.CONTACTED }),
    ).rejects.toThrow(AppDomainError);

    const updated = await updateLeadStatus(ctxA, leadA.id, {
      status: LeadStatus.QUALIFIED,
      notes: "Retorno agendado",
    });
    expect(updated.status).toBe(LeadStatus.QUALIFIED);
  });
});
