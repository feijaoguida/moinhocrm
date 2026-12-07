import { LeadStatus } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import type { AuthContext } from "@/modules/auth/types";
import {
  listPlatformLeads,
  submitPlatformLead,
  updatePlatformLead,
} from "@/modules/saas/leads-service";

const createdLeadIds: string[] = [];

function makeCtx(isPlatformAdmin: boolean, userId: string): AuthContext {
  return {
    userId,
    email: isPlatformAdmin ? "super@moinho.local" : "editor@moinho.local",
    name: isPlatformAdmin ? "Super Admin" : "Tenant Editor",
    isPlatformAdmin,
    sessionId: "test-session",
    tenantId: "test-tenant",
    tenantSlug: "moinhomaquinas",
    tenantName: "Moinho Máquinas",
    roleKey: isPlatformAdmin ? "TENANT_ADMIN" : "EDITOR",
    roleName: isPlatformAdmin ? "Admin" : "Editor",
    permissions: [],
  };
}

describe("SaaS platform leads service (isolation, LGPD & RBAC)", () => {
  afterAll(async () => {
    if (createdLeadIds.length > 0) {
      await prisma.auditLog.deleteMany({
        where: { resource: "platform_lead", resourceId: { in: createdLeadIds } },
      });
      await prisma.platformLead.deleteMany({ where: { id: { in: createdLeadIds } } });
    }
    await prisma.$disconnect();
  });

  it("requires LGPD consent, persists isolated PlatformLead, and restricts triage to Platform Admins", async () => {
    const suffix = Date.now().toString(36);

    // Must reject when LGPD consent is not accepted
    await expect(
      submitPlatformLead({
        name: "Lead Sem LGPD",
        email: `sem-lgpd-${suffix}@empresa.test`,
        message: "Quero testar a plataforma",
        consentAccepted: false,
      }),
    ).rejects.toThrow(AppDomainError);

    // Valid submission creates PlatformLead (isolated from client Lead table)
    const created = await submitPlatformLead(
      {
        name: "Diretor Industrial",
        email: `saas-${suffix}@industria.test`,
        phone: "(49) 99999-1111",
        company: `Indústria ${suffix}`,
        segment: "Equipamentos Industriais",
        desiredPlan: "professional",
        message: "Queremos migrar nosso site institucional e catálogo técnico para o MoinhoCMS.",
        consentAccepted: true,
      },
      "127.0.0.1",
    );
    createdLeadIds.push(created.id);

    expect(created.status).toBe(LeadStatus.NEW);
    expect(created.consentAccepted).toBe(true);
    expect(created.desiredPlan).toBe("professional");

    // Must NOT appear in multi-tenant client Lead table
    const clientLeads = await prisma.lead.findMany({
      where: { email: created.email },
    });
    expect(clientLeads).toHaveLength(0);

    const adminUser = await prisma.user.findFirst({
      where: { isPlatformAdmin: true },
      select: { id: true },
    });
    const actorId = adminUser?.id ?? "test-user";

    // Non-platform admin cannot update PlatformLead (403 FORBIDDEN)
    await expect(
      updatePlatformLead(makeCtx(false, actorId), created.id, { status: LeadStatus.CONTACTED }),
    ).rejects.toMatchObject({ code: "FORBIDDEN", statusCode: 403 });

    // Super Admin can list & update status/notes
    const listed = await listPlatformLeads({ search: suffix });
    expect(listed.some((item) => item.id === created.id)).toBe(true);

    const updated = await updatePlatformLead(makeCtx(true, actorId), created.id, {
      status: LeadStatus.QUALIFIED,
      notes: "Reunião agendada para quinta-feira.",
    });
    expect(updated.status).toBe(LeadStatus.QUALIFIED);
    expect(updated.notes).toContain("quinta-feira");
  });
});
