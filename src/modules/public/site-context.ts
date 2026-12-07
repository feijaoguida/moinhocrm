import { getMenuByKey } from "@/modules/menus/service";
import { buildBaseOrigin } from "@/modules/seo/metadata";
import { getTenantSiteSettings } from "@/modules/seo/service";
import { withBasePath } from "@/modules/tenants/reserved-slugs";
import { getPublicTenantContext } from "@/modules/tenants/resolve-tenant";
import { normalizeThemeKey, resolveTenantDefaultLogos } from "@/modules/themes/registry";
import { buildThemeCssVars, resolveThemeTokens } from "@/modules/themes/tokens";

export function buildWhatsappHref(
  whatsappNumber?: string | null,
  contactPhone?: string | null,
): string | null {
  const raw = (whatsappNumber || contactPhone || "").replace(/\D+/g, "");
  if (raw.length < 10) return null;
  const normalized = raw.length <= 11 ? `55${raw}` : raw;
  return `https://wa.me/${normalized}`;
}

function extractSafeSocialLinks(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === "string" && /^https?:\/\//i.test(value.trim())) {
      result[key] = value.trim();
    }
  }
  return result;
}

export async function loadPublicSiteContext() {
  const tenant = await getPublicTenantContext();
  if (!tenant) {
    return null;
  }

  const [settings, headerMenu, footerMenu] = await Promise.all([
    getTenantSiteSettings(tenant.tenantId),
    getMenuByKey(tenant.tenantId, "header"),
    getMenuByKey(tenant.tenantId, "footer"),
  ]);

  const baseOrigin = buildBaseOrigin(tenant.hostname);
  const basePath = tenant.basePath;
  const siteUrl = `${baseOrigin}${basePath}`;
  const brandName = settings.brandName?.trim() || tenant.name;
  const themeKey = normalizeThemeKey(settings.themeKey);
  const resolvedThemeTokens = resolveThemeTokens(themeKey, settings.themeTokens);
  const themeCssVars = buildThemeCssVars(themeKey, settings.themeTokens);
  const defaultLogos = resolveTenantDefaultLogos(themeKey, tenant.slug);
  const whatsappHref = buildWhatsappHref(settings.whatsappNumber, settings.contactPhone);
  const logoUrl = settings.logoMediaId
    ? withBasePath(basePath, `/api/media/${settings.logoMediaId}`)
    : defaultLogos.light;
  const darkLogoUrl = settings.logoMediaId
    ? withBasePath(basePath, `/api/media/${settings.logoMediaId}`)
    : defaultLogos.dark;
  const faviconUrl = settings.faviconMediaId
    ? withBasePath(basePath, `/api/media/${settings.faviconMediaId}`)
    : null;
  const socialLinks = extractSafeSocialLinks(settings.socialLinks);

  return {
    tenant,
    settings,
    themeKey,
    resolvedThemeTokens,
    themeCssVars,
    brandName,
    baseOrigin,
    basePath,
    siteUrl,
    whatsappHref,
    logoUrl,
    darkLogoUrl,
    faviconUrl,
    socialLinks,
    menuItems: headerMenu?.items ?? [],
    footerMenuItems: footerMenu?.items ?? [],
  };
}

export type PublicSiteContext = NonNullable<Awaited<ReturnType<typeof loadPublicSiteContext>>>;

export function shellPropsFromContext(ctx: PublicSiteContext) {
  return {
    themeKey: ctx.themeKey,
    themeCssVars: ctx.themeCssVars,
    brandName: ctx.brandName,
    baseOrigin: ctx.baseOrigin,
    basePath: ctx.basePath,
    contactEmail: ctx.settings.contactEmail,
    contactPhone: ctx.settings.contactPhone,
    whatsappHref: ctx.whatsappHref,
    logoUrl: ctx.logoUrl,
    darkLogoUrl: ctx.darkLogoUrl,
    faviconUrl: ctx.faviconUrl,
    address: ctx.settings.address,
    tagline: ctx.settings.tagline,
    socialLinks: ctx.socialLinks,
    menuItems: ctx.menuItems,
    footerMenuItems: ctx.footerMenuItems,
  };
}
