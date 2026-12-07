import { Prisma } from "@prisma/client";
import { z } from "zod";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { isSafeHref } from "@/lib/security/sanitize";
import { recordAuditLog } from "@/modules/audit/service";
import type { PlatformAuthContext } from "@/modules/auth/types";
import { normalizeThemeKey, THEME_KEYS, type ThemeKey } from "@/modules/themes/registry";
import {
  buildThemeCssVars,
  parseThemeTokens,
  resolveThemeTokens,
  themeTokensSchema,
  type ResolvedThemeTokens,
  type ThemeTokensInput,
} from "@/modules/themes/tokens";

export const PLATFORM_SETTING_ID = "default";

const optionalSafeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((val) => val === "" || isSafeHref(val), "URL inválida ou não permitida.")
  .nullable()
  .optional()
  .transform((val) => (val === "" ? null : val));

export const updatePlatformSettingsSchema = z.object({
  brandName: z.string().trim().min(2, "Informe o nome da plataforma.").max(120).optional(),
  tagline: z.string().trim().max(240).nullable().optional(),
  themeKey: z.enum(THEME_KEYS).optional(),
  themeTokens: themeTokensSchema.nullable().optional(),
  logoUrl: optionalSafeUrlSchema,
  darkLogoUrl: optionalSafeUrlSchema,
  faviconUrl: optionalSafeUrlSchema,
  errorLogRetentionDays: z.number().int().min(1).max(365).optional(),
  errorLogAutoRecycleEnabled: z.boolean().optional(),
  errorLogMaxRows: z.number().int().min(100).max(100_000).optional(),
});

export interface PlatformSettingsView {
  id: string;
  brandName: string;
  tagline: string | null;
  themeKey: ThemeKey;
  themeTokens: ThemeTokensInput | null;
  resolvedTokens: ResolvedThemeTokens;
  themeCssVars: Record<string, string>;
  logoUrl: string | null;
  darkLogoUrl: string | null;
  faviconUrl: string | null;
  landingContentJson: unknown;
  errorLogRetentionDays: number;
  errorLogAutoRecycleEnabled: boolean;
  errorLogMaxRows: number;
}

export function buildDefaultPlatformSettingsView(): PlatformSettingsView {
  const themeKey: ThemeKey = "rkspace-saas";
  return {
    id: PLATFORM_SETTING_ID,
    brandName: "RKSpace",
    tagline: "Seu negócio. Seu espaço digital.",
    themeKey,
    themeTokens: null,
    resolvedTokens: resolveThemeTokens(themeKey, null),
    themeCssVars: buildThemeCssVars(themeKey, null),
    logoUrl: "/brand/rkspace-logo.svg",
    darkLogoUrl: "/brand/rkspace-logo-dark.svg",
    faviconUrl: "/brand/rkspace-icon.svg",
    landingContentJson: null,
    errorLogRetentionDays: 30,
    errorLogAutoRecycleEnabled: true,
    errorLogMaxRows: 5000,
  };
}

/**
 * Loads the singleton platform settings with safe defensive defaults when not persisted yet.
 */
export async function getPlatformSettings(): Promise<PlatformSettingsView> {
  const defaults = buildDefaultPlatformSettingsView();
  try {
    const row = await prisma.platformSetting.findUnique({
      where: { id: PLATFORM_SETTING_ID },
      select: {
        id: true,
        brandName: true,
        tagline: true,
        themeKey: true,
        themeTokens: true,
        logoUrl: true,
        darkLogoUrl: true,
        faviconUrl: true,
        landingContentJson: true,
        errorLogRetentionDays: true,
        errorLogAutoRecycleEnabled: true,
        errorLogMaxRows: true,
      },
    });

    if (!row) {
      return defaults;
    }

    const themeKey = normalizeThemeKey(row.themeKey);
    const parsedTokens = parseThemeTokens(row.themeTokens);
    return {
      id: row.id,
      brandName: row.brandName,
      tagline: row.tagline,
      themeKey,
      themeTokens: parsedTokens,
      resolvedTokens: resolveThemeTokens(themeKey, parsedTokens),
      themeCssVars: buildThemeCssVars(themeKey, parsedTokens),
      logoUrl: row.logoUrl,
      darkLogoUrl: row.darkLogoUrl,
      faviconUrl: row.faviconUrl,
      landingContentJson: row.landingContentJson,
      errorLogRetentionDays: row.errorLogRetentionDays,
      errorLogAutoRecycleEnabled: row.errorLogAutoRecycleEnabled,
      errorLogMaxRows: row.errorLogMaxRows,
    };
  } catch {
    return defaults;
  }
}

/**
 * Updates global platform identity, theme, and error log retention policies (Super Admin only).
 */
export async function updatePlatformSettings(
  ctx: PlatformAuthContext,
  rawInput: z.input<typeof updatePlatformSettingsSchema>,
  ipAddress?: string | null,
): Promise<PlatformSettingsView> {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }

  const parsed = updatePlatformSettingsSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Configurações inválidas da plataforma.",
      400,
    );
  }

  const current = await getPlatformSettings();
  const data = parsed.data;
  const nextThemeKey = data.themeKey ?? current.themeKey;

  const updated = await prisma.platformSetting.upsert({
    where: { id: PLATFORM_SETTING_ID },
    update: {
      brandName: data.brandName ?? current.brandName,
      tagline: data.tagline !== undefined ? data.tagline : current.tagline,
      themeKey: nextThemeKey,
      ...(data.themeTokens !== undefined
        ? {
            themeTokens:
              data.themeTokens === null
                ? Prisma.JsonNull
                : (data.themeTokens as Prisma.InputJsonValue),
          }
        : {}),
      logoUrl: data.logoUrl !== undefined ? data.logoUrl : current.logoUrl,
      darkLogoUrl: data.darkLogoUrl !== undefined ? data.darkLogoUrl : current.darkLogoUrl,
      faviconUrl: data.faviconUrl !== undefined ? data.faviconUrl : current.faviconUrl,
      errorLogRetentionDays: data.errorLogRetentionDays ?? current.errorLogRetentionDays,
      errorLogAutoRecycleEnabled:
        data.errorLogAutoRecycleEnabled ?? current.errorLogAutoRecycleEnabled,
      errorLogMaxRows: data.errorLogMaxRows ?? current.errorLogMaxRows,
      updatedByUserId: ctx.userId,
    },
    create: {
      id: PLATFORM_SETTING_ID,
      brandName: data.brandName ?? current.brandName,
      tagline: data.tagline !== undefined ? data.tagline : current.tagline,
      themeKey: nextThemeKey,
      ...(data.themeTokens ? { themeTokens: data.themeTokens as Prisma.InputJsonValue } : {}),
      logoUrl: data.logoUrl ?? null,
      darkLogoUrl: data.darkLogoUrl ?? null,
      faviconUrl: data.faviconUrl ?? null,
      errorLogRetentionDays: data.errorLogRetentionDays ?? 30,
      errorLogAutoRecycleEnabled: data.errorLogAutoRecycleEnabled ?? true,
      errorLogMaxRows: data.errorLogMaxRows ?? 5000,
      updatedByUserId: ctx.userId,
    },
    select: {
      id: true,
      brandName: true,
      tagline: true,
      themeKey: true,
      themeTokens: true,
      logoUrl: true,
      darkLogoUrl: true,
      faviconUrl: true,
      landingContentJson: true,
      errorLogRetentionDays: true,
      errorLogAutoRecycleEnabled: true,
      errorLogMaxRows: true,
    },
  });

  await recordAuditLog({
    tenantId: null,
    actorUserId: ctx.userId,
    action: "backoffice.platform.settings_update",
    resource: "platform_setting",
    resourceId: PLATFORM_SETTING_ID,
    ipAddress: ipAddress ?? null,
    metadata: {
      brandName: updated.brandName,
      themeKey: updated.themeKey,
      errorLogRetentionDays: updated.errorLogRetentionDays,
      errorLogAutoRecycleEnabled: updated.errorLogAutoRecycleEnabled,
    },
  });

  const themeKey = normalizeThemeKey(updated.themeKey);
  const parsedTokens = parseThemeTokens(updated.themeTokens);
  return {
    id: updated.id,
    brandName: updated.brandName,
    tagline: updated.tagline,
    themeKey,
    themeTokens: parsedTokens,
    resolvedTokens: resolveThemeTokens(themeKey, parsedTokens),
    themeCssVars: buildThemeCssVars(themeKey, parsedTokens),
    logoUrl: updated.logoUrl,
    darkLogoUrl: updated.darkLogoUrl,
    faviconUrl: updated.faviconUrl,
    landingContentJson: updated.landingContentJson,
    errorLogRetentionDays: updated.errorLogRetentionDays,
    errorLogAutoRecycleEnabled: updated.errorLogAutoRecycleEnabled,
    errorLogMaxRows: updated.errorLogMaxRows,
  };
}
