import crypto from "node:crypto";
import { ContentStatus, MembershipStatus, Prisma, TenantStatus } from "@prisma/client";
import { z } from "zod";
import { getServerEnv, resolveEffectiveAppUrl } from "@/lib/env";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { signAccessToken } from "@/lib/security/jwt";
import { hashPassword } from "@/lib/security/password";
import { normalizeSlug } from "@/lib/validation/slug";
import { recordAuditLog } from "@/modules/audit/service";
import { PERMISSIONS, SYSTEM_ROLE_DEFINITIONS } from "@/modules/auth/permissions";
import type { AuthContext } from "@/modules/auth/types";
import { normalizeHostname } from "@/modules/domains/hostname";
import { createTenantDomain } from "@/modules/domains/service";
import { buildTenantAccessUrls, isReservedTenantSlug } from "@/modules/tenants/reserved-slugs";

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

export const provisionTenantSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome da empresa/tenant.").max(120),
  slug: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(2, "Slug deve ter ao menos 2 caracteres.").max(80).optional(),
  ),
  primaryHostname: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(3, "Domínio inválido.").max(253).optional(),
  ),
  adminName: z.string().trim().min(2, "Informe o nome do administrador inicial.").max(120),
  adminEmail: z.string().trim().email("Informe um e-mail válido para o administrador.").max(160),
  adminPassword: z.preprocess(
    emptyToUndefined,
    z.string().min(8, "A senha inicial deve ter no mínimo 8 caracteres.").max(120).optional(),
  ),
  createStarterHome: z.boolean().default(true),
  planKey: z.string().trim().min(2).max(40).default("starter"),
  allowCustomDomains: z.boolean().default(true),
  sourcePlatformLeadId: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
});

export const updateBackofficeTenantSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  status: z.nativeEnum(TenantStatus).optional(),
  planKey: z.string().trim().min(2).max(40).optional(),
  allowCustomDomains: z.boolean().optional(),
});

function generateTemporaryPassword(): string {
  return crypto.randomBytes(12).toString("base64url").slice(0, 14) + "A1!";
}

/**
 * Builds an AuthContext scoped to a target tenant so Platform Admins can invoke tenant domain operations.
 */
export function createScopedBackofficeContext(
  ctx: AuthContext,
  targetTenant: { id: string; slug: string; name: string },
): AuthContext {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }
  return {
    ...ctx,
    tenantId: targetTenant.id,
    tenantSlug: targetTenant.slug,
    tenantName: targetTenant.name,
    roleKey: "TENANT_ADMIN",
    roleName: "Super Admin (Backoffice)",
    permissions: PERMISSIONS.map((p) => p.key),
  };
}

function computeAccessUrlsForTenant(
  slug: string,
  domains: Array<{ hostname: string; isPrimary: boolean; status: string }>,
) {
  const env = getServerEnv();
  const primaryActive = domains.find((d) => d.isPrimary && d.status === "ACTIVE")?.hostname ?? null;
  return buildTenantAccessUrls({
    slug,
    appUrl: resolveEffectiveAppUrl(env),
    rootDomain: env.APP_ROOT_DOMAIN,
    primaryCustomDomain: primaryActive,
  });
}

export async function getBackofficeOverview() {
  const [
    tenantsTotal,
    tenantsActive,
    tenantsSuspended,
    domainsTotal,
    domainsActive,
    domainsPending,
    usersTotal,
    pagesTotal,
    productsTotal,
    leadsTotal,
    platformLeadsTotal,
    platformLeadsNew,
    recentTenantsRaw,
  ] = await Promise.all([
    prisma.tenant.count(),
    prisma.tenant.count({ where: { status: TenantStatus.ACTIVE } }),
    prisma.tenant.count({ where: { status: TenantStatus.SUSPENDED } }),
    prisma.domain.count(),
    prisma.domain.count({ where: { status: "ACTIVE" } }),
    prisma.domain.count({ where: { status: "PENDING" } }),
    prisma.user.count(),
    prisma.page.count(),
    prisma.product.count(),
    prisma.lead.count(),
    prisma.platformLead.count(),
    prisma.platformLead.count({ where: { status: "NEW" } }),
    prisma.tenant.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        planKey: true,
        allowCustomDomains: true,
        createdAt: true,
        domains: {
          select: { id: true, hostname: true, isPrimary: true, status: true },
        },
        _count: {
          select: { memberships: true, pages: true, products: true, leads: true },
        },
      },
    }),
  ]);

  return {
    metrics: {
      tenantsTotal,
      tenantsActive,
      tenantsSuspended,
      domainsTotal,
      domainsActive,
      domainsPending,
      usersTotal,
      pagesTotal,
      productsTotal,
      leadsTotal,
      platformLeadsTotal,
      platformLeadsNew,
    },
    recentTenants: recentTenantsRaw.map((t) => ({
      ...t,
      accessUrls: computeAccessUrlsForTenant(t.slug, t.domains),
    })),
  };
}

export async function listBackofficeTenants(filters?: { search?: string; status?: TenantStatus }) {
  const search = filters?.search?.trim();
  const tenants = await prisma.tenant.findMany({
    where: {
      ...(filters?.status ? { status: filters.status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { slug: { contains: search, mode: "insensitive" } },
              { domains: { some: { hostname: { contains: search, mode: "insensitive" } } } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      planKey: true,
      allowCustomDomains: true,
      createdAt: true,
      domains: {
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        select: { id: true, hostname: true, isPrimary: true, status: true },
      },
      memberships: {
        where: { role: { key: "TENANT_ADMIN" }, status: MembershipStatus.ACTIVE },
        take: 3,
        select: {
          user: { select: { id: true, name: true, email: true } },
        },
      },
      _count: {
        select: { memberships: true, pages: true, products: true, leads: true },
      },
    },
  });

  return tenants.map((t) => ({
    ...t,
    admins: t.memberships.map((m) => m.user),
    accessUrls: computeAccessUrlsForTenant(t.slug, t.domains),
  }));
}

export async function getBackofficeTenantDetail(tenantId: string) {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      planKey: true,
      allowCustomDomains: true,
      locale: true,
      timezone: true,
      createdAt: true,
      updatedAt: true,
      domains: {
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        select: {
          id: true,
          hostname: true,
          isPrimary: true,
          status: true,
          verifiedAt: true,
          verificationJson: true,
          lastCheckedAt: true,
          redirectToHostname: true,
          createdAt: true,
        },
      },
      memberships: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          status: true,
          createdAt: true,
          role: { select: { key: true, name: true } },
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              isActive: true,
              isPlatformAdmin: true,
            },
          },
        },
      },
      _count: {
        select: { pages: true, products: true, articles: true, leads: true, mediaAssets: true },
      },
    },
  });

  if (!tenant) {
    return null;
  }

  const env = getServerEnv();
  return {
    ...tenant,
    vercelMode: env.VERCEL_DOMAINS_MODE,
    accessUrls: computeAccessUrlsForTenant(tenant.slug, tenant.domains),
  };
}

export async function provisionTenantFromBackoffice(
  ctx: AuthContext,
  rawInput: z.input<typeof provisionTenantSchema>,
  ipAddress?: string | null,
) {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }

  const parsed = provisionTenantSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para criação do tenant.",
      400,
    );
  }

  const slug = normalizeSlug(parsed.data.slug ?? parsed.data.name);
  if (!slug) {
    throw new AppDomainError("INVALID_SLUG", "Informe um slug válido para o tenant.", 400);
  }
  if (isReservedTenantSlug(slug)) {
    throw new AppDomainError(
      "RESERVED_SLUG",
      `O slug "${slug}" é reservado pelo sistema. Escolha outro identificador.`,
      400,
    );
  }

  const primaryHostname = parsed.data.primaryHostname
    ? normalizeHostname(parsed.data.primaryHostname)
    : null;
  if (parsed.data.primaryHostname && !primaryHostname) {
    throw new AppDomainError("INVALID_HOSTNAME", "Domínio principal inválido.", 400);
  }

  const normalizedAdminEmail = parsed.data.adminEmail.trim().toLowerCase();

  const [existingSlug, existingHost, existingUser, allPermissions] = await Promise.all([
    prisma.tenant.findUnique({ where: { slug }, select: { id: true } }),
    primaryHostname
      ? prisma.domain.findUnique({ where: { hostname: primaryHostname }, select: { id: true } })
      : Promise.resolve(null),
    prisma.user.findUnique({
      where: { email: normalizedAdminEmail },
      select: { id: true, email: true, name: true },
    }),
    prisma.permission.findMany({ select: { id: true, key: true } }),
  ]);

  if (existingSlug) {
    throw new AppDomainError("SLUG_CONFLICT", "Já existe um tenant cadastrado com este slug.", 409);
  }
  if (existingHost) {
    throw new AppDomainError(
      "DOMAIN_CONFLICT",
      "Este domínio já está vinculado a outro tenant.",
      409,
    );
  }

  const permIdByKey = new Map(allPermissions.map((p) => [p.key, p.id]));
  const plainPassword = existingUser
    ? null
    : (parsed.data.adminPassword ?? generateTemporaryPassword());
  const generatedPassword = !existingUser && !parsed.data.adminPassword ? plainPassword : null;
  const passwordHash = plainPassword ? hashPassword(plainPassword) : null;

  const created = await prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: {
        name: parsed.data.name,
        slug,
        status: TenantStatus.ACTIVE,
        planKey: parsed.data.planKey,
        allowCustomDomains: parsed.data.allowCustomDomains,
        siteSetting: {
          create: {
            brandName: parsed.data.name,
          },
        },
      },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        planKey: true,
        allowCustomDomains: true,
      },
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

    const adminUser = existingUser
      ? existingUser
      : await tx.user.create({
          data: {
            name: parsed.data.adminName,
            email: normalizedAdminEmail,
            passwordHash: passwordHash as string,
            isActive: true,
          },
          select: { id: true, email: true, name: true },
        });

    if (adminRoleId) {
      await tx.membership.create({
        data: {
          tenantId: tenant.id,
          userId: adminUser.id,
          roleId: adminRoleId,
          status: MembershipStatus.ACTIVE,
        },
      });

      if (adminUser.id !== ctx.userId) {
        await tx.membership.create({
          data: {
            tenantId: tenant.id,
            userId: ctx.userId,
            roleId: adminRoleId,
            status: MembershipStatus.ACTIVE,
          },
        });
      }
    }

    if (parsed.data.createStarterHome) {
      const now = new Date();
      const homePage = await tx.page.create({
        data: {
          tenantId: tenant.id,
          title: "Início",
          slug: "home",
          summary: `Página inicial oficial de ${tenant.name}.`,
          templateKey: "default",
          status: ContentStatus.PUBLISHED,
          publishedAt: now,
          createdByUserId: adminUser.id,
          updatedByUserId: adminUser.id,
        },
        select: { id: true, title: true, slug: true, summary: true, templateKey: true },
      });

      const heroSection = await tx.pageSection.create({
        data: {
          tenantId: tenant.id,
          pageId: homePage.id,
          type: "hero",
          position: 0,
          variant: "default",
          isVisible: true,
          data: {
            eyebrow: "Site Oficial",
            headline: tenant.name,
            subheadline:
              "Personalize esta página inicial, cadastre equipamentos e gerencie conteúdos diretamente pelo painel administrativo.",
            primaryCta: { label: "Equipamentos", href: "/equipamentos" },
            secondaryCta: { label: "Contato", href: "/contato" },
          },
        },
        select: { id: true, type: true, variant: true, isVisible: true, data: true },
      });

      const snapshot = {
        meta: {
          title: homePage.title,
          slug: homePage.slug,
          summary: homePage.summary,
          templateKey: homePage.templateKey,
        },
        sections: [heroSection],
      };

      const revision = await tx.pageRevision.create({
        data: {
          tenantId: tenant.id,
          pageId: homePage.id,
          version: 1,
          title: homePage.title,
          slug: homePage.slug,
          summary: homePage.summary,
          templateKey: homePage.templateKey,
          status: ContentStatus.PUBLISHED,
          snapshot: snapshot as unknown as Prisma.InputJsonValue,
          createdByUserId: adminUser.id,
        },
        select: { id: true },
      });

      await tx.page.update({
        where: { id: homePage.id },
        data: { publishedRevisionId: revision.id, hasUnpublishedChanges: false },
      });
    }

    return { tenant, adminUser, isNewUser: !existingUser };
  });

  if (primaryHostname) {
    const scopedCtx = createScopedBackofficeContext(ctx, created.tenant);
    await createTenantDomain(scopedCtx, { hostname: primaryHostname, isPrimary: true }, ipAddress);
  }

  if (parsed.data.sourcePlatformLeadId) {
    await prisma.platformLead
      .update({
        where: { id: parsed.data.sourcePlatformLeadId },
        data: {
          convertedTenantId: created.tenant.id,
          status: "WON",
        },
      })
      .catch(() => null);
  }

  await recordAuditLog({
    tenantId: created.tenant.id,
    actorUserId: ctx.userId,
    action: "backoffice.tenant.provision",
    resource: "tenant",
    resourceId: created.tenant.id,
    ipAddress: ipAddress ?? null,
    metadata: {
      slug: created.tenant.slug,
      adminEmail: created.adminUser.email,
      primaryHostname,
      createStarterHome: parsed.data.createStarterHome,
    },
  });

  return {
    tenant: created.tenant,
    adminUser: {
      ...created.adminUser,
      isNewUser: created.isNewUser,
    },
    generatedPassword,
    accessUrls: computeAccessUrlsForTenant(
      created.tenant.slug,
      primaryHostname ? [{ hostname: primaryHostname, isPrimary: true, status: "PENDING" }] : [],
    ),
  };
}

export async function updateTenantFromBackoffice(
  ctx: AuthContext,
  tenantId: string,
  rawInput: z.input<typeof updateBackofficeTenantSchema>,
  ipAddress?: string | null,
) {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }

  const parsed = updateBackofficeTenantSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para atualizar tenant.",
      400,
    );
  }

  const current = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { id: true, name: true, slug: true, status: true },
  });
  if (!current) {
    throw new AppDomainError("NOT_FOUND", "Tenant não encontrado.", 404);
  }

  if (parsed.data.status === TenantStatus.SUSPENDED && current.id === ctx.tenantId) {
    throw new AppDomainError(
      "CANNOT_SUSPEND_CURRENT_TENANT",
      "Não é possível suspender o tenant da sua sessão ativa atual.",
      409,
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const next = await tx.tenant.update({
      where: { id: current.id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
        ...(parsed.data.planKey !== undefined ? { planKey: parsed.data.planKey } : {}),
        ...(parsed.data.allowCustomDomains !== undefined
          ? { allowCustomDomains: parsed.data.allowCustomDomains }
          : {}),
      },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        planKey: true,
        allowCustomDomains: true,
      },
    });

    if (parsed.data.status === TenantStatus.SUSPENDED) {
      await tx.session.updateMany({
        where: { activeTenantId: current.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    return next;
  });

  await recordAuditLog({
    tenantId: updated.id,
    actorUserId: ctx.userId,
    action: "backoffice.tenant.update",
    resource: "tenant",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
    metadata: parsed.data,
  });

  return updated;
}

export async function enterTenantAsPlatformAdmin(
  ctx: AuthContext,
  targetTenantId: string,
  ipAddress?: string | null,
) {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }

  const tenant = await prisma.tenant.findUnique({
    where: { id: targetTenantId },
    select: { id: true, slug: true, name: true, status: true },
  });
  if (!tenant) {
    throw new AppDomainError("NOT_FOUND", "Tenant não encontrado.", 404);
  }
  if (tenant.status !== TenantStatus.ACTIVE) {
    throw new AppDomainError(
      "TENANT_SUSPENDED",
      "Reative o tenant antes de acessar o painel administrativo.",
      409,
    );
  }

  const existingMembership = await prisma.membership.findUnique({
    where: { userId_tenantId: { userId: ctx.userId, tenantId: tenant.id } },
    select: { id: true, status: true },
  });

  if (!existingMembership) {
    const adminRole = await prisma.role.findUnique({
      where: { tenantId_key: { tenantId: tenant.id, key: "TENANT_ADMIN" } },
      select: { id: true },
    });
    if (!adminRole) {
      throw new AppDomainError("ROLE_MISSING", "Papel TENANT_ADMIN não encontrado no tenant.", 500);
    }
    await prisma.membership.create({
      data: {
        tenantId: tenant.id,
        userId: ctx.userId,
        roleId: adminRole.id,
        status: MembershipStatus.ACTIVE,
      },
    });
  } else if (existingMembership.status !== MembershipStatus.ACTIVE) {
    await prisma.membership.update({
      where: { id: existingMembership.id },
      data: { status: MembershipStatus.ACTIVE },
    });
  }

  await prisma.session.update({
    where: { id: ctx.sessionId },
    data: { activeTenantId: tenant.id },
  });

  const accessToken = await signAccessToken({
    userId: ctx.userId,
    sessionId: ctx.sessionId,
  });

  await recordAuditLog({
    tenantId: tenant.id,
    actorUserId: ctx.userId,
    action: "backoffice.enter_tenant",
    resource: "tenant",
    resourceId: tenant.id,
    ipAddress: ipAddress ?? null,
    metadata: { fromTenantId: ctx.tenantId, toTenantSlug: tenant.slug },
  });

  return {
    accessToken,
    tenant,
  };
}
