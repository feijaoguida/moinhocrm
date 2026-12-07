import { normalizeHostname } from "@/modules/domains/hostname";
import { buildBaseOrigin } from "@/modules/seo/metadata";

export const RESERVED_TENANT_SLUGS = new Set<string>([
  "admin",
  "backoffice",
  "api",
  "equipamentos",
  "conteudos",
  "projetos",
  "contato",
  "preview",
  "robots.txt",
  "sitemap.xml",
  "_next",
  "favicon.ico",
  "images",
  "brand",
  "assets",
  "static",
  "www",
  "app",
  "auth",
  "login",
]);

/**
 * Checks whether a normalized or raw tenant slug collides with system routes or reserved host labels.
 */
export function isReservedTenantSlug(rawSlug: string | null | undefined): boolean {
  if (!rawSlug) {
    return true;
  }
  return RESERVED_TENANT_SLUGS.has(rawSlug.trim().toLowerCase());
}

/**
 * Prefixes an internal app-relative href with the active tenant basePath (when in path mode).
 * External URLs, anchors, mailto/tel links, static /images/, and already-prefixed paths are untouched.
 */
export function withBasePath(basePath: string | null | undefined, href: string): string {
  const cleanBase = basePath ? basePath.replace(/\/+$/, "") : "";
  if (!cleanBase || !href) {
    return href || "/";
  }

  const trimmed = href.trim();
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("tel:") ||
    trimmed.startsWith("#") ||
    trimmed.startsWith("/images/") ||
    trimmed.startsWith("/brand/") ||
    trimmed === cleanBase ||
    trimmed.startsWith(`${cleanBase}/`) ||
    trimmed.startsWith(`${cleanBase}?`) ||
    trimmed.startsWith(`${cleanBase}#`)
  ) {
    return trimmed;
  }

  if (trimmed === "/") {
    return cleanBase;
  }

  if (trimmed.startsWith("/")) {
    return `${cleanBase}${trimmed}`;
  }

  return trimmed;
}

export interface TenantAccessUrls {
  pathUrl: string;
  subdomainUrl: string | null;
  primaryCustomDomainUrl: string | null;
}

/**
 * Computes all available public URLs for a tenant across path, SaaS subdomain, and custom domain modes.
 */
export function buildTenantAccessUrls(params: {
  slug: string;
  appUrl: string;
  rootDomain?: string | null;
  primaryCustomDomain?: string | null;
}): TenantAccessUrls {
  let appOrigin = "http://localhost:3000";
  let appHost = "localhost";
  let appPort = "";

  try {
    const parsed = new URL(params.appUrl);
    appOrigin = parsed.origin;
    appHost = parsed.hostname.toLowerCase();
    appPort = parsed.port ? `:${parsed.port}` : "";
  } catch {
    // Keep localhost defaults if APP_URL cannot be parsed
  }

  const rootHost =
    normalizeHostname(params.rootDomain) ?? normalizeHostname(appHost) ?? "localhost";
  const pathUrl = `${appOrigin}/${params.slug}`;

  let subdomainUrl: string | null = null;
  if (!rootHost.endsWith(".vercel.app")) {
    if (rootHost === "localhost" || rootHost === "127.0.0.1") {
      subdomainUrl = `http://${params.slug}.localhost${appPort}`;
    } else {
      subdomainUrl = `https://${params.slug}.${rootHost}`;
    }
  }

  const primaryCustomDomainUrl = params.primaryCustomDomain
    ? buildBaseOrigin(params.primaryCustomDomain)
    : null;

  return {
    pathUrl,
    subdomainUrl,
    primaryCustomDomainUrl,
  };
}
