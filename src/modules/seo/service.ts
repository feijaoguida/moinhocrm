import { Prisma } from "@prisma/client";
import { z } from "zod";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/modules/audit/service";
import type { AuthContext } from "@/modules/auth/types";
import { THEME_KEYS } from "@/modules/themes/registry";
import { themeTokensSchema } from "@/modules/themes/tokens";

export const updateSiteSettingsSchema = z.object({
  brandName: z.string().trim().max(120).nullable().optional(),
  tagline: z.string().trim().max(240).nullable().optional(),
  contactEmail: z
    .string()
    .trim()
    .email("E-mail de contato inválido.")
    .max(254)
    .nullable()
    .optional()
    .or(z.literal("").transform(() => null)),
  contactPhone: z.string().trim().max(40).nullable().optional(),
  whatsappNumber: z.string().trim().max(40).nullable().optional(),
  logoMediaId: z.string().trim().min(1).nullable().optional(),
  leadNotificationEmail: z
    .string()
    .trim()
    .email("E-mail de notificação de leads inválido.")
    .max(254)
    .nullable()
    .optional()
    .or(z.literal("").transform(() => null)),
  address: z.string().trim().max(300).nullable().optional(),
  socialLinks: z
    .record(
      z.string().trim().min(1).max(40),
      z
        .string()
        .trim()
        .url()
        .max(300)
        .refine((u) => /^https?:\/\//i.test(u), "URL social deve usar http:// ou https://."),
    )
    .nullable()
    .optional(),
  allowSearchIndexing: z.boolean().optional(),
  allowOaiSearchBot: z.boolean().optional(),
  allowGptBot: z.boolean().optional(),
  googleSiteVerification: z.string().trim().max(120).nullable().optional(),
  ga4MeasurementId: z
    .string()
    .trim()
    .regex(/^G-[A-Z0-9]+$/, "ID GA4 deve seguir o formato G-XXXXXXXXXX.")
    .nullable()
    .optional()
    .or(z.literal("").transform(() => null)),
  gtmContainerId: z
    .string()
    .trim()
    .regex(/^GTM-[A-Z0-9]+$/, "ID GTM deve seguir o formato GTM-XXXXXXX.")
    .nullable()
    .optional()
    .or(z.literal("").transform(() => null)),
  themeKey: z.enum(THEME_KEYS).optional(),
  themeTokens: themeTokensSchema.nullable().optional(),
  faviconMediaId: z.string().trim().min(1).nullable().optional(),
});

export const createRedirectSchema = z.object({
  fromPath: z.string().trim().min(1).max(300),
  toPath: z.string().trim().min(1).max(500),
  statusCode: z
    .number()
    .int()
    .refine((val) => val === 301 || val === 308, "Apenas códigos 301 ou 308 são permitidos.")
    .default(301),
});

function normalizeRedirectFromPath(rawPath: string): string {
  const trimmed = rawPath.trim();
  if (!trimmed || /[\s?#"<>]/.test(trimmed) || trimmed.includes("//")) {
    throw new AppDomainError("INVALID_PATH", "Caminho de origem inválido.", 400);
  }
  const withLeading = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  if (withLeading.length > 1 && withLeading.endsWith("/")) {
    return withLeading.slice(0, -1);
  }
  return withLeading;
}

function validateRedirectTarget(rawTarget: string): string {
  const trimmed = rawTarget.trim();
  if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) {
    throw new AppDomainError("INVALID_TARGET", "Destino de redirecionamento inválido.", 400);
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed.length > 1 && trimmed.endsWith("/") ? trimmed.slice(0, -1) : trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    // Fall through
  }

  throw new AppDomainError(
    "INVALID_TARGET",
    "O destino deve ser um caminho interno (/...) ou URL HTTPS.",
    400,
  );
}

/**
 * Fetches tenant site & SEO settings, returning safe defaults if not persisted yet.
 */
export async function getTenantSiteSettings(tenantId: string) {
  const existing = await prisma.siteSetting.findUnique({
    where: { tenantId },
    select: {
      brandName: true,
      tagline: true,
      contactEmail: true,
      contactPhone: true,
      whatsappNumber: true,
      logoMediaId: true,
      leadNotificationEmail: true,
      address: true,
      socialLinks: true,
      allowSearchIndexing: true,
      allowOaiSearchBot: true,
      allowGptBot: true,
      googleSiteVerification: true,
      ga4MeasurementId: true,
      gtmContainerId: true,
      themeKey: true,
      themeTokens: true,
      faviconMediaId: true,
    },
  });

  if (existing) {
    return existing;
  }

  return {
    brandName: null,
    tagline: null,
    contactEmail: null,
    contactPhone: null,
    whatsappNumber: null,
    logoMediaId: null,
    leadNotificationEmail: null,
    address: null,
    socialLinks: null,
    allowSearchIndexing: true,
    allowOaiSearchBot: true,
    allowGptBot: false,
    googleSiteVerification: null,
    ga4MeasurementId: null,
    gtmContainerId: null,
    themeKey: "industrial-default",
    themeTokens: null,
    faviconMediaId: null,
  };
}

/**
 * Updates tenant SEO, brand, and crawler visibility settings.
 */
export async function updateTenantSiteSettings(
  ctx: AuthContext,
  rawInput: z.input<typeof updateSiteSettingsSchema>,
  ipAddress?: string | null,
) {
  const parsed = updateSiteSettingsSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Configurações inválidas.",
      400,
    );
  }

  const data = parsed.data;
  if (data.logoMediaId) {
    const asset = await prisma.mediaAsset.findFirst({
      where: { id: data.logoMediaId, tenantId: ctx.tenantId },
      select: { id: true },
    });
    if (!asset) {
      throw new AppDomainError("INVALID_MEDIA", "Logotipo não encontrado neste tenant.", 400);
    }
  }
  if (data.faviconMediaId) {
    const asset = await prisma.mediaAsset.findFirst({
      where: { id: data.faviconMediaId, tenantId: ctx.tenantId },
      select: { id: true },
    });
    if (!asset) {
      throw new AppDomainError("INVALID_MEDIA", "Favicon não encontrado neste tenant.", 400);
    }
  }
  const current = await getTenantSiteSettings(ctx.tenantId);

  const updated = await prisma.siteSetting.upsert({
    where: { tenantId: ctx.tenantId },
    update: {
      brandName: data.brandName !== undefined ? data.brandName : current.brandName,
      tagline: data.tagline !== undefined ? data.tagline : current.tagline,
      contactEmail: data.contactEmail !== undefined ? data.contactEmail : current.contactEmail,
      contactPhone: data.contactPhone !== undefined ? data.contactPhone : current.contactPhone,
      whatsappNumber:
        data.whatsappNumber !== undefined ? data.whatsappNumber : current.whatsappNumber,
      logoMediaId: data.logoMediaId !== undefined ? data.logoMediaId : current.logoMediaId,
      faviconMediaId:
        data.faviconMediaId !== undefined ? data.faviconMediaId : current.faviconMediaId,
      leadNotificationEmail:
        data.leadNotificationEmail !== undefined
          ? data.leadNotificationEmail
          : current.leadNotificationEmail,
      address: data.address !== undefined ? data.address : current.address,
      ...(data.socialLinks !== undefined ? { socialLinks: data.socialLinks ?? undefined } : {}),
      allowSearchIndexing: data.allowSearchIndexing ?? current.allowSearchIndexing,
      allowOaiSearchBot: data.allowOaiSearchBot ?? current.allowOaiSearchBot,
      allowGptBot: data.allowGptBot ?? current.allowGptBot,
      googleSiteVerification:
        data.googleSiteVerification !== undefined
          ? data.googleSiteVerification
          : current.googleSiteVerification,
      ga4MeasurementId:
        data.ga4MeasurementId !== undefined ? data.ga4MeasurementId : current.ga4MeasurementId,
      gtmContainerId:
        data.gtmContainerId !== undefined ? data.gtmContainerId : current.gtmContainerId,
      themeKey: data.themeKey ?? current.themeKey,
      ...(data.themeTokens !== undefined
        ? {
            themeTokens:
              data.themeTokens === null
                ? Prisma.JsonNull
                : (data.themeTokens as Prisma.InputJsonValue),
          }
        : {}),
    },
    create: {
      tenantId: ctx.tenantId,
      brandName: data.brandName ?? null,
      tagline: data.tagline ?? null,
      contactEmail: data.contactEmail ?? null,
      contactPhone: data.contactPhone ?? null,
      whatsappNumber: data.whatsappNumber ?? null,
      logoMediaId: data.logoMediaId ?? null,
      faviconMediaId: data.faviconMediaId ?? null,
      leadNotificationEmail: data.leadNotificationEmail ?? null,
      address: data.address ?? null,
      ...(data.socialLinks ? { socialLinks: data.socialLinks } : {}),
      allowSearchIndexing: data.allowSearchIndexing ?? true,
      allowOaiSearchBot: data.allowOaiSearchBot ?? true,
      allowGptBot: data.allowGptBot ?? false,
      googleSiteVerification: data.googleSiteVerification ?? null,
      ga4MeasurementId: data.ga4MeasurementId ?? null,
      gtmContainerId: data.gtmContainerId ?? null,
      themeKey: data.themeKey ?? "industrial-default",
      ...(data.themeTokens ? { themeTokens: data.themeTokens as Prisma.InputJsonValue } : {}),
    },
    select: {
      brandName: true,
      tagline: true,
      contactEmail: true,
      contactPhone: true,
      whatsappNumber: true,
      logoMediaId: true,
      faviconMediaId: true,
      leadNotificationEmail: true,
      address: true,
      socialLinks: true,
      allowSearchIndexing: true,
      allowOaiSearchBot: true,
      allowGptBot: true,
      googleSiteVerification: true,
      ga4MeasurementId: true,
      gtmContainerId: true,
      themeKey: true,
      themeTokens: true,
    },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "seo.settings_update",
    resource: "site_setting",
    resourceId: ctx.tenantId,
    ipAddress: ipAddress ?? null,
    metadata: {
      allowSearchIndexing: updated.allowSearchIndexing,
      allowOaiSearchBot: updated.allowOaiSearchBot,
      allowGptBot: updated.allowGptBot,
    },
  });

  return updated;
}

/**
 * Lists redirects strictly scoped to tenantId.
 */
export async function listRedirects(tenantId: string) {
  return prisma.redirect.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      fromPath: true,
      toPath: true,
      statusCode: true,
      isActive: true,
      createdAt: true,
    },
  });
}

/**
 * Creates a 301/308 redirect for the active tenant, rejecting self-loops and unsafe targets.
 */
export async function createRedirect(
  ctx: AuthContext,
  rawInput: z.input<typeof createRedirectSchema>,
  ipAddress?: string | null,
) {
  const parsed = createRedirectSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para redirecionamento.",
      400,
    );
  }

  const fromPath = normalizeRedirectFromPath(parsed.data.fromPath);
  const toPath = validateRedirectTarget(parsed.data.toPath);

  if (fromPath === toPath) {
    throw new AppDomainError(
      "REDIRECT_LOOP",
      "Origem e destino do redirecionamento não podem ser iguais.",
      400,
    );
  }

  await assertNoRedirectCycle(ctx.tenantId, fromPath, toPath);

  const existing = await prisma.redirect.findUnique({
    where: { tenantId_fromPath: { tenantId: ctx.tenantId, fromPath } },
    select: { id: true },
  });
  if (existing) {
    throw new AppDomainError(
      "REDIRECT_CONFLICT",
      "Já existe um redirecionamento cadastrado para esta origem.",
      409,
    );
  }

  const redirect = await prisma.redirect.create({
    data: {
      tenantId: ctx.tenantId,
      fromPath,
      toPath,
      statusCode: parsed.data.statusCode,
      isActive: true,
    },
    select: {
      id: true,
      fromPath: true,
      toPath: true,
      statusCode: true,
      isActive: true,
      createdAt: true,
    },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "seo.redirect_create",
    resource: "redirect",
    resourceId: redirect.id,
    ipAddress: ipAddress ?? null,
    metadata: { fromPath: redirect.fromPath, statusCode: redirect.statusCode },
  });

  return redirect;
}

export async function deleteRedirect(
  ctx: AuthContext,
  redirectId: string,
  ipAddress?: string | null,
) {
  const existing = await prisma.redirect.findFirst({
    where: { id: redirectId, tenantId: ctx.tenantId },
    select: { id: true, fromPath: true },
  });

  if (!existing) {
    throw new AppDomainError("NOT_FOUND", "Redirecionamento não encontrado.", 404);
  }

  await prisma.redirect.delete({ where: { id: existing.id } });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "seo.redirect_delete",
    resource: "redirect",
    resourceId: existing.id,
    ipAddress: ipAddress ?? null,
    metadata: { fromPath: existing.fromPath },
  });

  return { deleted: true, id: existing.id };
}

/**
 * Resolves an active redirect rule strictly scoped to tenantId.
 */
export async function resolveActiveRedirect(tenantId: string, rawPath: string) {
  const normalized = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
  const lookup =
    normalized.length > 1 && normalized.endsWith("/") ? normalized.slice(0, -1) : normalized;

  return prisma.redirect.findFirst({
    where: {
      tenantId,
      fromPath: lookup,
      isActive: true,
    },
    select: {
      toPath: true,
      statusCode: true,
    },
  });
}

/**
 * Checks whether creating a redirect from `fromPath` to `toPath` would introduce an indirect cycle.
 */
export async function assertNoRedirectCycle(
  tenantId: string,
  fromPath: string,
  toPath: string,
  client: Prisma.TransactionClient | typeof prisma = prisma,
) {
  if (!toPath.startsWith("/")) {
    return;
  }

  let cursor: string = toPath;
  const visited = new Set<string>([fromPath]);

  for (let depth = 0; depth < 10; depth += 1) {
    if (visited.has(cursor)) {
      throw new AppDomainError(
        "REDIRECT_CYCLE",
        "Este redirecionamento cria um ciclo entre URLs.",
        400,
      );
    }
    visited.add(cursor);

    const next = await client.redirect.findUnique({
      where: { tenantId_fromPath: { tenantId, fromPath: cursor } },
      select: { toPath: true, isActive: true },
    });
    if (!next || !next.isActive || !next.toPath.startsWith("/")) {
      return;
    }
    cursor = next.toPath;
  }
}

/**
 * Creates or updates an automatic 301 redirect inside an active transaction when a published slug changes.
 */
export async function upsertAutoRedirectInTx(
  tx: Prisma.TransactionClient,
  tenantId: string,
  rawFromPath: string,
  rawToPath: string,
) {
  const fromPath = normalizeRedirectFromPath(rawFromPath);
  const toPath = validateRedirectTarget(rawToPath);
  if (fromPath === toPath) return;

  // Remove reverse redirect if slug was previously moved in the opposite direction
  await tx.redirect.deleteMany({
    where: { tenantId, fromPath: toPath, toPath: fromPath },
  });

  await assertNoRedirectCycle(tenantId, fromPath, toPath, tx);

  await tx.redirect.upsert({
    where: { tenantId_fromPath: { tenantId, fromPath } },
    update: { toPath, statusCode: 301, isActive: true },
    create: {
      tenantId,
      fromPath,
      toPath,
      statusCode: 301,
      isActive: true,
    },
  });
}
