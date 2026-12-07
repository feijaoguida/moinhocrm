import { DomainStatus, Prisma } from "@prisma/client";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import {
  registerDomainInVercel,
  removeDomainFromVercel,
  verifyDomainInVercel,
} from "@/lib/vercel/domains";
import { recordAuditLog } from "@/modules/audit/service";
import type { AuthContext } from "@/modules/auth/types";
import { normalizeHostname } from "@/modules/domains/hostname";

export const createDomainInputSchema = z.object({
  hostname: z.string().trim().min(3, "Informe um domínio válido.").max(253),
  isPrimary: z.boolean().default(false),
  status: z.nativeEnum(DomainStatus).optional(),
  redirectToHostname: z.string().trim().max(253).optional().nullable(),
});

export const updateDomainInputSchema = z.object({
  isPrimary: z.boolean().optional(),
  status: z.nativeEnum(DomainStatus).optional(),
});

const DOMAIN_SELECT = {
  id: true,
  hostname: true,
  isPrimary: true,
  status: true,
  verifiedAt: true,
  verificationJson: true,
  lastCheckedAt: true,
  redirectToHostname: true,
  createdAt: true,
} as const;

export async function listTenantDomains(tenantId: string) {
  return prisma.domain.findMany({
    where: { tenantId },
    orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
    select: DOMAIN_SELECT,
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

  const redirectToHostname = parsed.data.redirectToHostname
    ? normalizeHostname(parsed.data.redirectToHostname)
    : null;
  if (parsed.data.redirectToHostname && !redirectToHostname) {
    throw new AppDomainError("INVALID_HOSTNAME", "Domínio de redirecionamento inválido.", 400);
  }
  if (redirectToHostname && redirectToHostname === hostname) {
    throw new AppDomainError(
      "INVALID_HOSTNAME",
      "O domínio de redirecionamento não pode ser igual ao próprio domínio.",
      400,
    );
  }

  const [tenant, existing] = await Promise.all([
    prisma.tenant.findUnique({
      where: { id: ctx.tenantId },
      select: { id: true, allowCustomDomains: true },
    }),
    prisma.domain.findUnique({
      where: { hostname },
      select: { id: true },
    }),
  ]);

  if (!tenant) {
    throw new AppDomainError("NOT_FOUND", "Tenant não encontrado.", 404);
  }
  if (!tenant.allowCustomDomains && !ctx.isPlatformAdmin) {
    throw new AppDomainError(
      "PLAN_FEATURE_DISABLED",
      "Seu plano atual não permite adicionar domínios próprios.",
      403,
    );
  }
  if (existing) {
    throw new AppDomainError("DOMAIN_CONFLICT", "Este domínio já está vinculado a um tenant.", 409);
  }

  const vercelStatus = await registerDomainInVercel(hostname, { redirectToHostname });
  const env = getServerEnv();
  const initialStatus =
    env.VERCEL_DOMAINS_MODE === "live"
      ? vercelStatus.verified && !vercelStatus.misconfigured
        ? DomainStatus.ACTIVE
        : DomainStatus.PENDING
      : (parsed.data.status ?? DomainStatus.PENDING);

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
        status: initialStatus,
        verifiedAt: initialStatus === DomainStatus.ACTIVE ? new Date() : null,
        verificationJson: vercelStatus as unknown as Prisma.InputJsonValue,
        lastCheckedAt: new Date(),
        redirectToHostname,
      },
      select: DOMAIN_SELECT,
    });
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "domains.create",
    resource: "domain",
    resourceId: domain.id,
    ipAddress: ipAddress ?? null,
    metadata: {
      hostname: domain.hostname,
      isPrimary: domain.isPrimary,
      status: domain.status,
      provider: vercelStatus.provider,
    },
  });

  return domain;
}

export async function verifyTenantDomain(
  ctx: AuthContext,
  domainId: string,
  ipAddress?: string | null,
) {
  const current = await prisma.domain.findFirst({
    where: { id: domainId, tenantId: ctx.tenantId },
    select: { id: true, hostname: true, status: true, verifiedAt: true },
  });
  if (!current) {
    throw new AppDomainError("NOT_FOUND", "Domínio não encontrado neste tenant.", 404);
  }

  const verification = await verifyDomainInVercel(current.hostname);
  const isVerified = verification.verified && !verification.misconfigured;
  const nextStatus = isVerified
    ? DomainStatus.ACTIVE
    : current.status === DomainStatus.DISABLED
      ? DomainStatus.DISABLED
      : DomainStatus.PENDING;

  const updated = await prisma.domain.update({
    where: { id: current.id },
    data: {
      status: nextStatus,
      verifiedAt: isVerified ? (current.verifiedAt ?? new Date()) : null,
      verificationJson: verification as unknown as Prisma.InputJsonValue,
      lastCheckedAt: new Date(),
    },
    select: DOMAIN_SELECT,
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "domains.verify",
    resource: "domain",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
    metadata: {
      hostname: updated.hostname,
      verified: isVerified,
      status: updated.status,
      provider: verification.provider,
    },
  });

  return {
    domain: updated,
    verification,
  };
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
      select: DOMAIN_SELECT,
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
  const current = await prisma.domain.findFirst({
    where: { id: domainId, tenantId: ctx.tenantId },
    select: { id: true, hostname: true, status: true },
  });
  if (!current) {
    throw new AppDomainError("NOT_FOUND", "Domínio não encontrado neste tenant.", 404);
  }

  if (current.status === DomainStatus.ACTIVE) {
    const activeCount = await prisma.domain.count({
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

  await removeDomainFromVercel(current.hostname);

  const deleted = await prisma.$transaction(async (tx) => {
    const fresh = await tx.domain.findFirst({
      where: { id: domainId, tenantId: ctx.tenantId },
      select: { id: true, hostname: true, status: true },
    });
    if (!fresh) {
      throw new AppDomainError("NOT_FOUND", "Domínio não encontrado neste tenant.", 404);
    }
    if (fresh.status === DomainStatus.ACTIVE) {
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

    await tx.domain.delete({ where: { id: fresh.id } });
    return fresh;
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
