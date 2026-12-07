import { DomainStatus, MembershipStatus } from "@prisma/client";
import { z } from "zod";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { signAccessToken } from "@/lib/security/jwt";
import { normalizeSlug } from "@/lib/validation/slug";
import { recordAuditLog } from "@/modules/audit/service";
import { SYSTEM_ROLE_DEFINITIONS } from "@/modules/auth/permissions";
import type { AuthContext } from "@/modules/auth/types";
import { normalizeHostname } from "@/modules/domains/hostname";
import { isReservedTenantSlug } from "@/modules/tenants/reserved-slugs";

export const createTenantInputSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do tenant.").max(120),
  slug: z.string().trim().min(2).max(80).optional(),
  primaryHostname: z.string().trim().min(3, "Informe o domínio principal.").max(253),
});

export async function listUserActiveTenants(userId: string) {
  const memberships = await prisma.membership.findMany({
    where: {
      userId,
      status: MembershipStatus.ACTIVE,
      tenant: { status: "ACTIVE" },
    },
    orderBy: { createdAt: "asc" },
    select: {
      tenant: {
        select: { id: true, slug: true, name: true },
      },
      role: {
        select: { key: true, name: true },
      },
    },
  });

  return memberships.map((m) => ({
    tenantId: m.tenant.id,
    tenantSlug: m.tenant.slug,
    tenantName: m.tenant.name,
    roleKey: m.role.key,
    roleName: m.role.name,
  }));
}

export async function switchSessionTenant(
  ctx: AuthContext,
  targetTenantId: string,
  ipAddress?: string | null,
) {
  const membership = await prisma.membership.findUnique({
    where: {
      userId_tenantId: {
        userId: ctx.userId,
        tenantId: targetTenantId,
      },
    },
    select: {
      status: true,
      tenant: { select: { id: true, slug: true, name: true, status: true } },
    },
  });

  if (
    !membership ||
    membership.status !== MembershipStatus.ACTIVE ||
    membership.tenant.status !== "ACTIVE"
  ) {
    throw new AppDomainError("FORBIDDEN", "Você não possui vínculo ativo com este tenant.", 403);
  }

  await prisma.session.update({
    where: { id: ctx.sessionId },
    data: { activeTenantId: membership.tenant.id },
  });

  const accessToken = await signAccessToken({
    userId: ctx.userId,
    sessionId: ctx.sessionId,
  });

  await recordAuditLog({
    tenantId: membership.tenant.id,
    actorUserId: ctx.userId,
    action: "auth.switch_tenant",
    resource: "tenant",
    resourceId: membership.tenant.id,
    ipAddress: ipAddress ?? null,
    metadata: { fromTenantId: ctx.tenantId, toTenantSlug: membership.tenant.slug },
  });

  return {
    accessToken,
    tenant: membership.tenant,
  };
}

export async function listAllTenants() {
  return prisma.tenant.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      createdAt: true,
      domains: {
        select: { id: true, hostname: true, isPrimary: true, status: true },
      },
      _count: {
        select: { memberships: true, pages: true, products: true },
      },
    },
  });
}

export async function createTenantWithBootstrap(
  ctx: AuthContext,
  rawInput: z.input<typeof createTenantInputSchema>,
  ipAddress?: string | null,
) {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError(
      "FORBIDDEN",
      "Apenas administradores da plataforma podem criar tenants.",
      403,
    );
  }

  const parsed = createTenantInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para criação de tenant.",
      400,
    );
  }

  const slug = normalizeSlug(parsed.data.slug ?? parsed.data.name);
  const hostname = normalizeHostname(parsed.data.primaryHostname);
  if (!slug || !hostname) {
    throw new AppDomainError("INVALID_INPUT", "Slug ou domínio principal inválido.", 400);
  }
  if (isReservedTenantSlug(slug)) {
    throw new AppDomainError("RESERVED_SLUG", "Este slug é reservado pelo sistema.", 400);
  }

  const [existingSlug, existingHost] = await Promise.all([
    prisma.tenant.findUnique({ where: { slug }, select: { id: true } }),
    prisma.domain.findUnique({ where: { hostname }, select: { id: true } }),
  ]);
  if (existingSlug) {
    throw new AppDomainError("SLUG_CONFLICT", "Já existe um tenant com este slug.", 409);
  }
  if (existingHost) {
    throw new AppDomainError("DOMAIN_CONFLICT", "Este domínio já está cadastrado.", 409);
  }

  const allPermissions = await prisma.permission.findMany({
    select: { id: true, key: true },
  });
  const permIdByKey = new Map(allPermissions.map((p) => [p.key, p.id]));

  const created = await prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: {
        name: parsed.data.name,
        slug,
        domains: {
          create: {
            hostname,
            isPrimary: true,
            status: DomainStatus.ACTIVE,
            verifiedAt: new Date(),
          },
        },
        siteSetting: {
          create: {
            brandName: parsed.data.name,
          },
        },
      },
      select: { id: true, name: true, slug: true, status: true },
    });

    let adminRoleId: string | null = null;
    for (const def of SYSTEM_ROLE_DEFINITIONS) {
      const role = await tx.role.create({
        data: {
          tenantId: tenant.id,
          key: def.key,
          name: def.name,
          description: def.description,
          isSystem: true,
        },
        select: { id: true, key: true },
      });
      if (role.key === "TENANT_ADMIN") {
        adminRoleId = role.id;
      }

      const permLinks = def.permissions
        .map((key) => permIdByKey.get(key))
        .filter((id): id is string => Boolean(id));
      if (permLinks.length > 0) {
        await tx.rolePermission.createMany({
          data: permLinks.map((permissionId) => ({ roleId: role.id, permissionId })),
        });
      }
    }

    if (adminRoleId) {
      await tx.membership.create({
        data: {
          tenantId: tenant.id,
          userId: ctx.userId,
          roleId: adminRoleId,
          status: MembershipStatus.ACTIVE,
        },
      });
    }

    return tenant;
  });

  await recordAuditLog({
    tenantId: created.id,
    actorUserId: ctx.userId,
    action: "tenants.create",
    resource: "tenant",
    resourceId: created.id,
    ipAddress: ipAddress ?? null,
    metadata: { slug: created.slug, hostname },
  });

  return created;
}
