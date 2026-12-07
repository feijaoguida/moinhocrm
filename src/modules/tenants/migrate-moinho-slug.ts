import type { Prisma, PrismaClient } from "@prisma/client";
import { normalizeHostname } from "@/modules/domains/hostname";
import { isRootPlatformHost, type ProxyRoutingEnv } from "@/modules/tenants/proxy-routing";

export type MigrateMoinhoSlugResult =
  | {
      status: "migrated";
      tenantId: string;
      mergedStarterStubId: string | null;
      preservedMemberEmails: string[];
      removedRootDomains: string[];
    }
  | {
      status: "already_migrated";
      tenantId: string;
      removedRootDomains: string[];
    }
  | {
      status: "conflict";
      sourceTenantId: string;
      targetTenantId: string;
      reason: string;
    }
  | {
      status: "not_found";
    };

/**
 * Checks whether a hostname is a platform root host that must NEVER be bound to a tenant in Domain.
 */
export function isPlatformRootDomainHostname(
  rawHostname: string | null | undefined,
  env: ProxyRoutingEnv,
): boolean {
  const normalized = normalizeHostname(rawHostname);
  if (!normalized) {
    return false;
  }

  if (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized.endsWith(".vercel.app")
  ) {
    return true;
  }

  return isRootPlatformHost(normalized, env);
}

/**
 * Idempotently migrates the legacy "moinho" tenant to slug "moinhomaquinas" in-place,
 * safely folding a starter stub "moinhomaquinas" tenant (if created by earlier seed runs)
 * without losing content, leads, memberships, or real custom domains, and removes
 * platform root hostnames (localhost, *.vercel.app, APP_ROOT_DOMAIN) from Domain.
 */
export async function migrateMoinhoTenantSlug(
  db: PrismaClient,
  env: ProxyRoutingEnv,
): Promise<MigrateMoinhoSlugResult> {
  const [source, target] = await Promise.all([
    db.tenant.findUnique({
      where: { slug: "moinho" },
      select: {
        id: true,
        slug: true,
        domains: { select: { id: true, hostname: true } },
      },
    }),
    db.tenant.findUnique({
      where: { slug: "moinhomaquinas" },
      select: {
        id: true,
        slug: true,
        domains: { select: { id: true, hostname: true, isPrimary: true } },
        memberships: {
          select: {
            id: true,
            userId: true,
            status: true,
            role: { select: { key: true } },
            user: { select: { email: true } },
          },
        },
        _count: {
          select: {
            pages: true,
            products: true,
            articles: true,
            projectCases: true,
            leads: true,
            mediaAssets: true,
            menus: true,
          },
        },
      },
    }),
  ]);

  if (!source && !target) {
    return { status: "not_found" };
  }

  // Already migrated: only clean leftover platform root hostnames if any
  if (!source && target) {
    const rootDomainIds: string[] = [];
    const removedRootDomains: string[] = [];

    for (const d of target.domains) {
      if (isPlatformRootDomainHostname(d.hostname, env)) {
        rootDomainIds.push(d.id);
        removedRootDomains.push(d.hostname);
      }
    }

    if (rootDomainIds.length > 0) {
      await db.$transaction(async (tx) => {
        await tx.domain.deleteMany({
          where: { id: { in: rootDomainIds } },
        });
        await tx.auditLog.create({
          data: {
            tenantId: target.id,
            action: "tenant.root_domains_cleaned",
            resource: "domain",
            resourceId: target.id,
            metadata: {
              slug: "moinhomaquinas",
              removedRootDomains,
            } as Prisma.InputJsonValue,
          },
        });
      });
    }

    return {
      status: "already_migrated",
      tenantId: target.id,
      removedRootDomains,
    };
  }

  // source exists
  if (!source) {
    return { status: "not_found" };
  }

  let mergedStarterStubId: string | null = null;
  const preservedMemberEmails: string[] = [];

  if (target) {
    const isStarterStub =
      target._count.products === 0 &&
      target._count.articles === 0 &&
      target._count.projectCases === 0 &&
      target._count.leads === 0 &&
      target._count.mediaAssets === 0 &&
      target._count.menus === 0 &&
      target._count.pages <= 1;

    if (!isStarterStub) {
      return {
        status: "conflict",
        sourceTenantId: source.id,
        targetTenantId: target.id,
        reason:
          'Ambos os tenants "moinho" e "moinhomaquinas" possuem conteúdo próprio. Resolva manualmente antes de renomear.',
      };
    }

    mergedStarterStubId = target.id;
  }

  const removedRootDomains: string[] = [];

  await db.$transaction(async (tx) => {
    if (target && mergedStarterStubId) {
      // Preserve memberships from the starter stub onto the real source tenant
      const sourceRoles = await tx.role.findMany({
        where: { tenantId: source.id },
        select: { id: true, key: true },
      });
      const roleByKey = new Map(sourceRoles.map((r) => [r.key, r.id]));
      const fallbackRoleId = roleByKey.get("TENANT_ADMIN") ?? sourceRoles[0]?.id ?? null;

      for (const membership of target.memberships) {
        const targetRoleId = roleByKey.get(membership.role.key) ?? fallbackRoleId;
        if (!targetRoleId) continue;

        const existingMembership = await tx.membership.findUnique({
          where: {
            userId_tenantId: {
              userId: membership.userId,
              tenantId: source.id,
            },
          },
          select: { id: true },
        });

        if (!existingMembership) {
          await tx.membership.create({
            data: {
              userId: membership.userId,
              tenantId: source.id,
              roleId: targetRoleId,
              status: membership.status,
            },
          });
          preservedMemberEmails.push(membership.user.email);
        }
      }

      // Preserve any real (non-root) custom domains from the starter stub
      for (const domain of target.domains) {
        if (isPlatformRootDomainHostname(domain.hostname, env)) {
          removedRootDomains.push(domain.hostname);
          await tx.domain.delete({ where: { id: domain.id } });
        } else {
          await tx.domain.update({
            where: { id: domain.id },
            data: { tenantId: source.id },
          });
        }
      }

      // Delete the empty starter stub so the unique slug "moinhomaquinas" is freed
      await tx.tenant.delete({ where: { id: target.id } });
    }

    // Rename legacy "moinho" tenant in-place to "moinhomaquinas"
    await tx.tenant.update({
      where: { id: source.id },
      data: { slug: "moinhomaquinas" },
    });

    // Remove any platform root hostnames bound to the migrated tenant
    const sourceDomains = await tx.domain.findMany({
      where: { tenantId: source.id },
      select: { id: true, hostname: true },
    });
    const rootIdsToDelete: string[] = [];
    for (const d of sourceDomains) {
      if (isPlatformRootDomainHostname(d.hostname, env)) {
        rootIdsToDelete.push(d.id);
        removedRootDomains.push(d.hostname);
      }
    }
    if (rootIdsToDelete.length > 0) {
      await tx.domain.deleteMany({
        where: { id: { in: rootIdsToDelete } },
      });
    }

    await tx.auditLog.create({
      data: {
        tenantId: source.id,
        action: "tenant.slug_migrated",
        resource: "tenant",
        resourceId: source.id,
        metadata: {
          fromSlug: "moinho",
          toSlug: "moinhomaquinas",
          mergedStarterStubId,
          preservedMemberEmails,
          removedRootDomains,
        } as Prisma.InputJsonValue,
      },
    });
  });

  return {
    status: "migrated",
    tenantId: source.id,
    mergedStarterStubId,
    preservedMemberEmails,
    removedRootDomains,
  };
}

