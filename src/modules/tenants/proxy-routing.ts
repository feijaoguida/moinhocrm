import type { ServerEnv } from "@/lib/env";
import { normalizeHostname } from "@/modules/domains/hostname";
import { isReservedTenantSlug } from "@/modules/tenants/reserved-slugs";

export const INTERNAL_TENANT_SLUG_HEADER = "x-tenant-path-slug";
export const INTERNAL_TENANT_BASE_PATH_HEADER = "x-tenant-base-path";
export const INTERNAL_TENANT_HEADERS = [
  INTERNAL_TENANT_SLUG_HEADER,
  INTERNAL_TENANT_BASE_PATH_HEADER,
  "x-tenant-mode",
] as const;

const SLUG_FORMAT_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export type ProxyRoutingEnv = Pick<
  ServerEnv,
  | "NODE_ENV"
  | "APP_ENV"
  | "APP_URL"
  | "APP_ROOT_DOMAIN"
  | "DEFAULT_TENANT_HOST"
  | "VERCEL_URL"
  | "VERCEL_BRANCH_URL"
  | "VERCEL_PROJECT_PRODUCTION_URL"
>;

export const LEGACY_TENANT_SLUG_REDIRECTS: Record<string, string> = {
  moinho: "moinhomaquinas",
};

export type ProxyRoutingDecision =
  | { action: "next" }
  | {
      action: "rewrite";
      rewritePathname: string;
      rewriteSearch: string;
      tenantSlug: string;
      basePath: string;
    }
  | {
      action: "redirect";
      destinationPathname: string;
      destinationSearch: string;
      status: 308;
    };

/**
 * Extracts the normalized primary host header, prioritizing x-forwarded-host over host.
 */
export function extractPrimaryHostHeader(headers: {
  get(name: string): string | null;
}): string | null {
  const forwarded = headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = headers.get("host")?.trim();
  return forwarded || host || null;
}

/**
 * Checks whether a normalized hostname matches the platform root domain (where /<slug> path routing applies).
 */
export function isRootPlatformHost(hostname: string | null, env: ProxyRoutingEnv): boolean {
  if (!hostname) {
    return false;
  }

  const normalized = normalizeHostname(hostname);
  if (!normalized) {
    return false;
  }

  const rootFromEnv = normalizeHostname(env.APP_ROOT_DOMAIN);
  if (rootFromEnv && normalized === rootFromEnv) {
    return true;
  }

  try {
    const appUrlHost = normalizeHostname(new URL(env.APP_URL).host);
    if (appUrlHost && normalized === appUrlHost) {
      return true;
    }
  } catch {
    // Ignore malformed APP_URL
  }

  const defaultHost = normalizeHostname(env.DEFAULT_TENANT_HOST);
  if (defaultHost && normalized === defaultHost) {
    return true;
  }

  // All *.vercel.app hosts belong to the platform (no wildcard/custom tenant domains on .vercel.app)
  if (normalized.endsWith(".vercel.app")) {
    return true;
  }

  for (const vercelHost of [
    env.VERCEL_PROJECT_PRODUCTION_URL,
    env.VERCEL_BRANCH_URL,
    env.VERCEL_URL,
  ]) {
    const normalizedVercelHost = normalizeHostname(vercelHost);
    if (normalizedVercelHost && normalized === normalizedVercelHost) {
      return true;
    }
  }

  if (env.NODE_ENV !== "production" || env.APP_ENV === "local") {
    return normalized === "localhost" || normalized === "127.0.0.1";
  }

  return false;
}

/**
 * Extracts a tenant slug from a SaaS wildcard subdomain (e.g. empresa1.sistemasaas.com.br or empresa1.localhost).
 */
export function extractSubdomainSlug(
  hostname: string | null,
  env: Pick<ServerEnv, "NODE_ENV" | "APP_ENV" | "APP_ROOT_DOMAIN">,
): string | null {
  const normalized = normalizeHostname(hostname);
  if (!normalized) {
    return null;
  }

  const candidateRoots: string[] = [];
  const configuredRoot = normalizeHostname(env.APP_ROOT_DOMAIN);
  if (configuredRoot && !configuredRoot.endsWith(".vercel.app")) {
    candidateRoots.push(configuredRoot);
  }
  if (env.NODE_ENV !== "production" || env.APP_ENV === "local") {
    if (!candidateRoots.includes("localhost")) {
      candidateRoots.push("localhost");
    }
  }

  for (const root of candidateRoots) {
    const suffix = `.${root}`;
    if (!normalized.endsWith(suffix)) {
      continue;
    }

    const prefix = normalized.slice(0, normalized.length - suffix.length);
    if (!prefix || prefix.includes(".") || isReservedTenantSlug(prefix)) {
      return null;
    }
    if (!SLUG_FORMAT_REGEX.test(prefix)) {
      return null;
    }
    return prefix;
  }

  return null;
}

/**
 * Computes whether an incoming request on the platform root domain should rewrite /<slug>/** to a public tenant route.
 */
export async function decideProxyRouting(input: {
  hostname: string | null;
  pathname: string;
  search: string;
  env: ProxyRoutingEnv;
  tenantSlugExists: (slug: string) => Promise<boolean>;
}): Promise<ProxyRoutingDecision> {
  if (!isRootPlatformHost(input.hostname, input.env)) {
    return { action: "next" };
  }

  const segments = input.pathname.split("/").filter(Boolean);
  if (segments.length === 0) {
    return { action: "next" };
  }

  const firstSegment = segments[0]?.toLowerCase() ?? "";
  if (
    !firstSegment ||
    isReservedTenantSlug(firstSegment) ||
    !SLUG_FORMAT_REGEX.test(firstSegment)
  ) {
    return { action: "next" };
  }

  const restSegments = segments.slice(1);
  if (restSegments[0] && ["admin", "backoffice"].includes(restSegments[0].toLowerCase())) {
    return { action: "next" };
  }

  const exists = await input.tenantSlugExists(firstSegment);
  if (!exists) {
    const legacyTarget = LEGACY_TENANT_SLUG_REDIRECTS[firstSegment];
    if (legacyTarget && (await input.tenantSlugExists(legacyTarget))) {
      const destinationPathname =
        restSegments.length > 0 ? `/${legacyTarget}/${restSegments.join("/")}` : `/${legacyTarget}`;
      return {
        action: "redirect",
        destinationPathname,
        destinationSearch: input.search,
        status: 308,
      };
    }
    return { action: "next" };
  }

  const rewritePathname = restSegments.length > 0 ? `/${restSegments.join("/")}` : "/";
  return {
    action: "rewrite",
    rewritePathname,
    rewriteSearch: input.search,
    tenantSlug: firstSegment,
    basePath: `/${firstSegment}`,
  };
}
