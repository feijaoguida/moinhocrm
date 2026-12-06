import { headers } from "next/headers";
import { getServerEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { normalizeHostname } from "@/modules/domains/hostname";

export interface ResolvedTenantContext {
  tenantId: string;
  slug: string;
  name: string;
  locale: string;
  timezone: string;
  hostname: string;
  domainId: string;
}

/**
 * Resolves an active tenant from a normalized and verified domain hostname.
 * Never trusts client-supplied tenant headers.
 */
export async function resolveTenantByHost(
  rawHost: string | null | undefined,
): Promise<ResolvedTenantContext | null> {
  const env = getServerEnv();
  let hostname = normalizeHostname(rawHost);

  if (env.NODE_ENV !== "production" && (!hostname || hostname === "127.0.0.1")) {
    hostname = normalizeHostname(env.DEFAULT_TENANT_HOST);
  }

  if (!hostname) {
    return null;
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

  if (!domain) {
    return null;
  }

  return {
    tenantId: domain.tenant.id,
    slug: domain.tenant.slug,
    name: domain.tenant.name,
    locale: domain.tenant.locale,
    timezone: domain.tenant.timezone,
    hostname: domain.hostname,
    domainId: domain.id,
  };
}

/**
 * Resolves the public tenant context for the current incoming Next.js request.
 */
export async function getPublicTenantContext(): Promise<ResolvedTenantContext | null> {
  const requestHeaders = await headers();
  const rawHost = requestHeaders.get("host") ?? requestHeaders.get("x-forwarded-host");
  return resolveTenantByHost(rawHost);
}
