import { headers } from "next/headers";
import { getServerEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { normalizeHostname } from "@/modules/domains/hostname";
import {
  extractPrimaryHostHeader,
  extractSubdomainSlug,
  INTERNAL_TENANT_SLUG_HEADER,
  isRootPlatformHost,
} from "@/modules/tenants/proxy-routing";

export type TenantResolutionMode = "custom_domain" | "subdomain" | "path";

export interface ResolvedTenantContext {
  tenantId: string;
  slug: string;
  name: string;
  locale: string;
  timezone: string;
  hostname: string;
  domainId: string | null;
  basePath: string;
  resolutionMode: TenantResolutionMode;
}

/**
 * Resolves an active tenant using hybrid SaaS priority:
 * 1. Verified path slug injected by src/proxy.ts on the platform root domain (`/<slug>`).
 * 2. Active and verified custom Domain match (`empresa1.com.br` or configured host).
 * 3. Active SaaS wildcard subdomain (`empresa1.<APP_ROOT_DOMAIN>` or `empresa1.localhost`).
 *
 * Never trusts client-supplied tenant headers directly outside the root host rewrite contract.
 */
export async function resolveTenantByHost(
  rawHost: string | null | undefined,
  options?: { pathTenantSlug?: string | null },
): Promise<ResolvedTenantContext | null> {
  const env = getServerEnv();
  let hostname = normalizeHostname(rawHost);

  if (env.NODE_ENV !== "production" && (!hostname || hostname === "127.0.0.1")) {
    hostname = normalizeHostname(env.DEFAULT_TENANT_HOST);
  }

  if (!hostname) {
    return null;
  }

  const pathSlug = options?.pathTenantSlug?.trim().toLowerCase() || null;
  if (isRootPlatformHost(hostname, env)) {
    if (!pathSlug) {
      // Platform root host without a verified /<slug> prefix always belongs to the SaaS landing page
      return null;
    }

    const tenant = await prisma.tenant.findFirst({
      where: {
        slug: pathSlug,
        status: "ACTIVE",
      },
      select: {
        id: true,
        slug: true,
        name: true,
        locale: true,
        timezone: true,
      },
    });

    if (!tenant) {
      return null;
    }

    return {
      tenantId: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      locale: tenant.locale,
      timezone: tenant.timezone,
      hostname,
      domainId: null,
      basePath: `/${tenant.slug}`,
      resolutionMode: "path",
    };
  }

  const domain = await prisma.domain.findFirst({
    where: {
      hostname,
      status: "ACTIVE",
      verifiedAt: { not: null },
      tenant: {
        status: "ACTIVE",
      },
    },
    select: {
      id: true,
      hostname: true,
      tenant: {
        select: {
          id: true,
          slug: true,
          name: true,
          locale: true,
          timezone: true,
        },
      },
    },
  });

  if (domain) {
    return {
      tenantId: domain.tenant.id,
      slug: domain.tenant.slug,
      name: domain.tenant.name,
      locale: domain.tenant.locale,
      timezone: domain.tenant.timezone,
      hostname: domain.hostname,
      domainId: domain.id,
      basePath: "",
      resolutionMode: "custom_domain",
    };
  }

  const subdomainSlug = extractSubdomainSlug(hostname, env);
  if (subdomainSlug) {
    const tenant = await prisma.tenant.findFirst({
      where: {
        slug: subdomainSlug,
        status: "ACTIVE",
      },
      select: {
        id: true,
        slug: true,
        name: true,
        locale: true,
        timezone: true,
      },
    });

    if (tenant) {
      return {
        tenantId: tenant.id,
        slug: tenant.slug,
        name: tenant.name,
        locale: tenant.locale,
        timezone: tenant.timezone,
        hostname,
        domainId: null,
        basePath: "",
        resolutionMode: "subdomain",
      };
    }
  }

  return null;
}

/**
 * Resolves the public tenant context from an HTTP Header bag (Next.js headers() or Request.headers).
 */
export async function resolveTenantFromHeaders(headerBag: {
  get(name: string): string | null;
}): Promise<ResolvedTenantContext | null> {
  const rawHost = extractPrimaryHostHeader(headerBag);
  const pathTenantSlug = headerBag.get(INTERNAL_TENANT_SLUG_HEADER);
  return resolveTenantByHost(rawHost, { pathTenantSlug });
}

/**
 * Checks whether an HTTP request targets the platform root host directly (without a /<slug> tenant rewrite).
 */
export function isPlatformRootRequest(headerBag: { get(name: string): string | null }): {
  isRoot: boolean;
  hostname: string | null;
  rawHost: string | null;
} {
  const env = getServerEnv();
  const rawHost = extractPrimaryHostHeader(headerBag);
  const pathTenantSlug = headerBag.get(INTERNAL_TENANT_SLUG_HEADER)?.trim() || null;

  let hostname = normalizeHostname(rawHost);
  if (env.NODE_ENV !== "production" && (!hostname || hostname === "127.0.0.1")) {
    hostname = normalizeHostname(env.DEFAULT_TENANT_HOST) ?? "localhost";
  }

  return {
    isRoot: Boolean(!pathTenantSlug && hostname && isRootPlatformHost(hostname, env)),
    hostname,
    rawHost: rawHost?.trim().toLowerCase() || hostname,
  };
}

/**
 * Resolves the public tenant context for the current incoming Next.js request.
 */
export async function getPublicTenantContext(): Promise<ResolvedTenantContext | null> {
  const requestHeaders = await headers();
  return resolveTenantFromHeaders(requestHeaders);
}

/**
 * Checks whether the current incoming Next.js request targets the SaaS platform root host.
 */
export async function getPlatformRootContext(): Promise<{
  isRoot: boolean;
  hostname: string | null;
  rawHost: string | null;
}> {
  const requestHeaders = await headers();
  return isPlatformRootRequest(requestHeaders);
}
