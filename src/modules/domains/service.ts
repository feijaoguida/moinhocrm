import { DomainStatus } from "@prisma/client";
import { z } from "zod";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/modules/audit/service";
import type { AuthContext } from "@/modules/auth/types";
import { normalizeHostname } from "@/modules/domains/hostname";

export const createDomainInputSchema = z.object({
  hostname: z.string().trim().min(3, "Informe um domínio válido.").max(253),
  isPrimary: z.boolean().default(false),
  status: z.nativeEnum(DomainStatus).default(DomainStatus.ACTIVE),
});

export const updateDomainInputSchema = z.object({
  isPrimary: z.boolean().optional(),
  status: z.nativeEnum(DomainStatus).optional(),
});

export async function listTenantDomains(tenantId: string) {
  return prisma.domain.findMany({
    where: { tenantId },
    orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      hostname: true,
      isPrimary: true,
      status: true,
      verifiedAt: true,
      createdAt: true,
    },
  });
}

export async function createTenantDomain(
  ctx: AuthContext,
  rawInput: z.input<typeof createDomainInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = createDomainInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Domínio inválido.",
      400,
    );
  }

  const hostname = normalizeHostname(parsed.data.hostname);
  if (!hostname) {
    throw new AppDomainError(
      "INVALID_HOSTNAME",
      "Hostname inválido. Informe apenas o domínio (ex.: moinhomaquinas.com.br).",
      400,
    );
  }

  const existing = await prisma.domain.findUnique({
    where: { hostname },
    select: { id: true },
  });
  if (existing) {
    throw new AppDomainError("DOMAIN_CONFLICT", "Este domínio já está vinculado a um tenant.", 409);
  }

  const domain = await prisma.$transaction(async (tx) => {
    if (parsed.data.isPrimary) {
      await tx.domain.updateMany({
        where: { tenantId: ctx.tenantId, isPrimary: true },
        data: { isPrimary: false },
      });
    }

    return tx.domain.create({
      data: {
        tenantId: ctx.tenantId,
        hostname,
        isPrimary: parsed.data.isPrimary,
        status: parsed.data.status,
        verifiedAt: parsed.data.status === DomainStatus.ACTIVE ? new Date() : null,
      },
      select: {
        id: true,
        hostname: true,
        isPrimary: true,
        status: true,
        verifiedAt: true,
        createdAt: true,
      },
    });
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "domains.create",
    resource: "domain",
    resourceId: domain.id,
    ipAddress: ipAddress ?? null,
    metadata: { hostname: domain.hostname, isPrimary: domain.isPrimary, status: domain.status },
  });

  return domain;
}

export async function updateTenantDomain(
  ctx: AuthContext,
  domainId: string,
  rawInput: z.input<typeof updateDomainInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = updateDomainInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError("VALIDATION_ERROR", "Dados inválidos para atualizar domínio.", 400);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const current = await tx.domain.findFirst({
      where: { id: domainId, tenantId: ctx.tenantId },
      select: { id: true, hostname: true, isPrimary: true, status: true },
    });
    if (!current) {
      throw new AppDomainError("NOT_FOUND", "Domínio não encontrado neste tenant.", 404);
    }

    const nextStatus = parsed.data.status ?? current.status;
    if (current.status === DomainStatus.ACTIVE && nextStatus !== DomainStatus.ACTIVE) {
      const activeCount = await tx.domain.count({
        where: { tenantId: ctx.tenantId, status: DomainStatus.ACTIVE },
      });
      if (activeCount <= 1) {
        throw new AppDomainError(
          "LAST_ACTIVE_DOMAIN",
          "Não é possível desativar o único domínio ativo do tenant.",
          409,
        );
      }
    }

    const nextPrimary = parsed.data.isPrimary ?? current.isPrimary;
    if (nextPrimary && !current.isPrimary) {
      await tx.domain.updateMany({
        where: { tenantId: ctx.tenantId, isPrimary: true },
        data: { isPrimary: false },
      });
    }

    return tx.domain.update({
      where: { id: current.id },
      data: {
        isPrimary: nextPrimary,
        status: nextStatus,
        ...(nextStatus === DomainStatus.ACTIVE ? { verifiedAt: new Date() } : {}),
      },
      select: {
        id: true,
        hostname: true,
        isPrimary: true,
        status: true,
        verifiedAt: true,
        createdAt: true,
      },
    });
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "domains.update",
    resource: "domain",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
    metadata: { hostname: updated.hostname, isPrimary: updated.isPrimary, status: updated.status },
  });

  return updated;
}

export async function deleteTenantDomain(
  ctx: AuthContext,
  domainId: string,
  ipAddress?: string | null,
) {
  const deleted = await prisma.$transaction(async (tx) => {
    const current = await tx.domain.findFirst({
      where: { id: domainId, tenantId: ctx.tenantId },
      select: { id: true, hostname: true, status: true },
    });
    if (!current) {
      throw new AppDomainError("NOT_FOUND", "Domínio não encontrado neste tenant.", 404);
    }

    if (current.status === DomainStatus.ACTIVE) {
      const activeCount = await tx.domain.count({
        where: { tenantId: ctx.tenantId, status: DomainStatus.ACTIVE },
      });
      if (activeCount <= 1) {
        throw new AppDomainError(
          "LAST_ACTIVE_DOMAIN",
          "Não é possível remover o único domínio ativo do tenant.",
          409,
        );
      }
    }

    await tx.domain.delete({ where: { id: current.id } });
    return current;
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "domains.delete",
    resource: "domain",
    resourceId: deleted.id,
    ipAddress: ipAddress ?? null,
    metadata: { hostname: deleted.hostname },
  });

  return { deleted: true, id: deleted.id };
}
