import { Prisma } from "@prisma/client";
import { z } from "zod";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { normalizeSlug } from "@/lib/validation/slug";
import { recordAuditLog } from "@/modules/audit/service";
import type { PlatformAuthContext } from "@/modules/auth/types";
import { SAAS_PLAN_PROFILES } from "@/modules/saas/landing-content";

export const planLimitsSchema = z
  .object({
    maxPages: z.number().int().min(1).max(10_000).optional(),
    maxProducts: z.number().int().min(1).max(100_000).optional(),
    maxUsers: z.number().int().min(1).max(1000).optional(),
    maxStorageMb: z.number().int().min(10).max(1_000_000).optional(),
    allowAi: z.boolean().optional(),
    allowCustomDomains: z.boolean().optional(),
  })
  .strict();

export const createPlatformPlanSchema = z.object({
  key: z.string().trim().min(2, "Informe a chave do plano.").max(40),
  name: z.string().trim().min(2, "Informe o nome do plano.").max(80),
  badge: z.string().trim().max(40).nullable().optional(),
  subtitle: z.string().trim().min(4, "Informe o subtítulo do plano.").max(280),
  priceLabel: z.string().trim().min(1).max(60).default("Sob consulta"),
  billingCycle: z.enum(["custom", "monthly", "yearly"]).default("custom"),
  ctaLabel: z.string().trim().min(2).max(80).default("Solicitar demonstração"),
  features: z
    .array(z.string().trim().min(1).max(200))
    .min(1, "Informe ao menos 1 benefício.")
    .max(20),
  limits: planLimitsSchema.nullable().optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  position: z.number().int().min(0).max(999).default(0),
});

export const updatePlatformPlanSchema = createPlatformPlanSchema
  .partial()
  .omit({ key: true })
  .extend({
    key: z.string().trim().min(2).max(40).optional(),
  });

export interface PlatformPlanView {
  id: string;
  key: string;
  name: string;
  badge: string | null;
  subtitle: string;
  priceLabel: string;
  billingCycle: string;
  ctaLabel: string;
  features: string[];
  limits: z.infer<typeof planLimitsSchema> | null;
  isFeatured: boolean;
  isActive: boolean;
  position: number;
  tenantCount?: number;
}

export function getDefaultPlatformPlans(): PlatformPlanView[] {
  return SAAS_PLAN_PROFILES.map((p, idx) => ({
    id: `default-${p.key}`,
    key: p.key,
    name: p.name,
    badge: p.badge ?? null,
    subtitle: p.subtitle,
    priceLabel: "Proposta sob consulta comercial",
    billingCycle: "custom",
    ctaLabel: p.ctaLabel,
    features: [...p.included],
    limits: null,
    isFeatured: p.key === "professional",
    isActive: true,
    position: idx,
  }));
}

function mapPlanRecord(
  row: {
    id: string;
    key: string;
    name: string;
    badge: string | null;
    subtitle: string;
    priceLabel: string;
    billingCycle: string;
    ctaLabel: string;
    features: unknown;
    limits: unknown;
    isFeatured: boolean;
    isActive: boolean;
    position: number;
  },
  tenantCount?: number,
): PlatformPlanView {
  const features = Array.isArray(row.features)
    ? row.features.filter((f): f is string => typeof f === "string")
    : [];
  const parsedLimits = planLimitsSchema.safeParse(row.limits);
  return {
    id: row.id,
    key: row.key,
    name: row.name,
    badge: row.badge,
    subtitle: row.subtitle,
    priceLabel: row.priceLabel,
    billingCycle: row.billingCycle,
    ctaLabel: row.ctaLabel,
    features,
    limits: parsedLimits.success ? parsedLimits.data : null,
    isFeatured: row.isFeatured,
    isActive: row.isActive,
    position: row.position,
    ...(tenantCount !== undefined ? { tenantCount } : {}),
  };
}

/**
 * Seeds the 3 default SaaS plans idempotently when the table is empty.
 */
export async function ensureDefaultPlatformPlans(
  client: Prisma.TransactionClient | typeof prisma = prisma,
) {
  const existingCount = await client.platformPlan.count();
  if (existingCount > 0) {
    return;
  }

  for (const def of getDefaultPlatformPlans()) {
    await client.platformPlan.upsert({
      where: { key: def.key },
      update: {},
      create: {
        key: def.key,
        name: def.name,
        badge: def.badge,
        subtitle: def.subtitle,
        priceLabel: def.priceLabel,
        billingCycle: def.billingCycle,
        ctaLabel: def.ctaLabel,
        features: def.features,
        isFeatured: def.isFeatured,
        isActive: def.isActive,
        position: def.position,
      },
    });
  }
}

/**
 * Lists all plans for the Backoffice management view, including tenant usage counts.
 */
export async function listPlatformPlans(): Promise<PlatformPlanView[]> {
  await ensureDefaultPlatformPlans();
  const [rows, tenantCounts] = await Promise.all([
    prisma.platformPlan.findMany({
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    }),
    prisma.tenant.groupBy({
      by: ["planKey"],
      _count: { _all: true },
    }),
  ]);

  const countByKey = new Map(tenantCounts.map((c) => [c.planKey, c._count._all]));
  return rows.map((row) => mapPlanRecord(row, countByKey.get(row.key) ?? 0));
}

/**
 * Lists active plans for the public SaaS landing page and tenant selectors (safe fallback).
 */
export async function listActivePublicPlans(): Promise<PlatformPlanView[]> {
  try {
    await ensureDefaultPlatformPlans();
    const rows = await prisma.platformPlan.findMany({
      where: { isActive: true },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    });
    if (rows.length === 0) {
      return getDefaultPlatformPlans();
    }
    return rows.map((row) => mapPlanRecord(row));
  } catch {
    return getDefaultPlatformPlans();
  }
}

export async function createPlatformPlan(
  ctx: PlatformAuthContext,
  rawInput: z.input<typeof createPlatformPlanSchema>,
  ipAddress?: string | null,
): Promise<PlatformPlanView> {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }

  const parsed = createPlatformPlanSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para criação do plano.",
      400,
    );
  }

  const key = normalizeSlug(parsed.data.key);
  if (key.length < 2) {
    throw new AppDomainError("INVALID_KEY", "Chave do plano inválida.", 400);
  }

  const conflict = await prisma.platformPlan.findUnique({
    where: { key },
    select: { id: true },
  });
  if (conflict) {
    throw new AppDomainError("PLAN_KEY_CONFLICT", `Já existe um plano com chave "${key}".`, 409);
  }

  const created = await prisma.platformPlan.create({
    data: {
      key,
      name: parsed.data.name,
      badge: parsed.data.badge || null,
      subtitle: parsed.data.subtitle,
      priceLabel: parsed.data.priceLabel,
      billingCycle: parsed.data.billingCycle,
      ctaLabel: parsed.data.ctaLabel,
      features: parsed.data.features,
      ...(parsed.data.limits ? { limits: parsed.data.limits as Prisma.InputJsonValue } : {}),
      isFeatured: parsed.data.isFeatured,
      isActive: parsed.data.isActive,
      position: parsed.data.position,
    },
  });

  await recordAuditLog({
    tenantId: null,
    actorUserId: ctx.userId,
    action: "backoffice.plan.create",
    resource: "platform_plan",
    resourceId: created.id,
    ipAddress: ipAddress ?? null,
    metadata: { key: created.key, name: created.name },
  });

  return mapPlanRecord(created, 0);
}

export async function updatePlatformPlan(
  ctx: PlatformAuthContext,
  planId: string,
  rawInput: z.input<typeof updatePlatformPlanSchema>,
  ipAddress?: string | null,
): Promise<PlatformPlanView> {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }

  const parsed = updatePlatformPlanSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para atualizar plano.",
      400,
    );
  }

  const current = await prisma.platformPlan.findUnique({ where: { id: planId } });
  if (!current) {
    throw new AppDomainError("NOT_FOUND", "Plano não encontrado.", 404);
  }

  let nextKey = current.key;
  if (parsed.data.key && normalizeSlug(parsed.data.key) !== current.key) {
    nextKey = normalizeSlug(parsed.data.key);
    const conflict = await prisma.platformPlan.findFirst({
      where: { key: nextKey, id: { not: current.id } },
      select: { id: true },
    });
    if (conflict) {
      throw new AppDomainError("PLAN_KEY_CONFLICT", `A chave "${nextKey}" já está em uso.`, 409);
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const next = await tx.platformPlan.update({
      where: { id: current.id },
      data: {
        key: nextKey,
        name: parsed.data.name ?? current.name,
        badge: parsed.data.badge !== undefined ? parsed.data.badge : current.badge,
        subtitle: parsed.data.subtitle ?? current.subtitle,
        priceLabel: parsed.data.priceLabel ?? current.priceLabel,
        billingCycle: parsed.data.billingCycle ?? current.billingCycle,
        ctaLabel: parsed.data.ctaLabel ?? current.ctaLabel,
        ...(parsed.data.features !== undefined ? { features: parsed.data.features } : {}),
        ...(parsed.data.limits !== undefined
          ? {
              limits:
                parsed.data.limits === null
                  ? Prisma.JsonNull
                  : (parsed.data.limits as Prisma.InputJsonValue),
            }
          : {}),
        isFeatured: parsed.data.isFeatured ?? current.isFeatured,
        isActive: parsed.data.isActive ?? current.isActive,
        position: parsed.data.position ?? current.position,
      },
    });

    if (nextKey !== current.key) {
      await tx.tenant.updateMany({
        where: { planKey: current.key },
        data: { planKey: nextKey },
      });
    }

    return next;
  });

  await recordAuditLog({
    tenantId: null,
    actorUserId: ctx.userId,
    action: "backoffice.plan.update",
    resource: "platform_plan",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
    metadata: { key: updated.key, isActive: updated.isActive },
  });

  const tenantCount = await prisma.tenant.count({ where: { planKey: updated.key } });
  return mapPlanRecord(updated, tenantCount);
}

export async function deletePlatformPlan(
  ctx: PlatformAuthContext,
  planId: string,
  ipAddress?: string | null,
) {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }

  const current = await prisma.platformPlan.findUnique({ where: { id: planId } });
  if (!current) {
    throw new AppDomainError("NOT_FOUND", "Plano não encontrado.", 404);
  }

  const linkedTenants = await prisma.tenant.count({ where: { planKey: current.key } });
  if (linkedTenants > 0) {
    throw new AppDomainError(
      "PLAN_IN_USE",
      `Existem ${linkedTenants} tenant(s) vinculados ao plano "${current.name}". Desative o plano ou migre os tenants antes de excluir.`,
      409,
    );
  }

  await prisma.platformPlan.delete({ where: { id: current.id } });

  await recordAuditLog({
    tenantId: null,
    actorUserId: ctx.userId,
    action: "backoffice.plan.delete",
    resource: "platform_plan",
    resourceId: current.id,
    ipAddress: ipAddress ?? null,
    metadata: { key: current.key, name: current.name },
  });

  return { deleted: true, id: current.id };
}
