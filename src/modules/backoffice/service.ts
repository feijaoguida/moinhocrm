import crypto from "node:crypto";
import {
  ContentStatus,
  MembershipStatus,
  Prisma,
  SessionScope,
  TenantStatus,
} from "@prisma/client";
import { z } from "zod";
import { getServerEnv, resolveEffectiveAppUrl } from "@/lib/env";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { signAccessToken } from "@/lib/security/jwt";
import { hashPassword } from "@/lib/security/password";
import { normalizeSlug } from "@/lib/validation/slug";
import { removeDomainFromVercel } from "@/lib/vercel/domains";
import { recordAuditLog } from "@/modules/audit/service";
import { PERMISSIONS, SYSTEM_ROLE_DEFINITIONS } from "@/modules/auth/permissions";
import type { AuthContext, PlatformAuthContext } from "@/modules/auth/types";
import { normalizeHostname } from "@/modules/domains/hostname";
import { createTenantDomain } from "@/modules/domains/service";
import { buildTenantAccessUrls, isReservedTenantSlug } from "@/modules/tenants/reserved-slugs";
import { normalizeThemeKey, THEME_KEYS } from "@/modules/themes/registry";
import { parseThemeTokens, themeTokensSchema } from "@/modules/themes/tokens";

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
  slug: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(2, "Slug deve ter ao menos 2 caracteres.").max(80).optional(),
  ),
  status: z.nativeEnum(TenantStatus).optional(),
  planKey: z.string().trim().min(2).max(40).optional(),
  allowCustomDomains: z.boolean().optional(),
  locale: z.string().trim().min(2).max(20).optional(),
  timezone: z.string().trim().min(2).max(60).optional(),
  themeKey: z.enum(THEME_KEYS).optional(),
  themeTokens: themeTokensSchema.nullable().optional(),
});

export const deleteBackofficeTenantSchema = z.object({
  confirmSlug: z.string().trim().min(1, "Digite o slug do tenant para confirmar a exclusão."),
});

export const createBackofficeTenantUserSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do usuário.").max(120),
  email: z.string().trim().email("Informe um e-mail válido.").max(160),
  password: z.string().min(8, "A senha deve ter no mínimo 8 caracteres.").max(120),
  roleId: z.string().trim().min(1, "Selecione um papel."),
});

export const updateBackofficeTenantUserSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  roleId: z.string().trim().min(1).optional(),
  status: z.nativeEnum(MembershipStatus).optional(),
  password: z.preprocess(
    emptyToUndefined,
    z.string().min(8, "A nova senha deve ter no mínimo 8 caracteres.").max(120).optional(),
  ),
});

function generateTemporaryPassword(): string {
  return crypto.randomBytes(12).toString("base64url").slice(0, 14) + "A1!";
}

/**
 * Builds an AuthContext scoped to a target tenant so Platform Admins can invoke tenant domain operations.
 */
export function createScopedBackofficeContext(
  ctx: PlatformAuthContext | AuthContext,
  targetTenant: { id: string; slug: string; name: string },
): AuthContext {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }
  return {
    userId: ctx.userId,
    email: ctx.email,
    name: ctx.name,
    isPlatformAdmin: true,
    sessionId: ctx.sessionId,
    scope: "PLATFORM_IMPERSONATION",
    isImpersonating: true,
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
    prisma.platformLead.count().catch(() => 0),
    prisma.platformLead.count({ where: { status: "NEW" } }).catch(() => 0),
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
      siteSetting: {
        select: {
          themeKey: true,
          themeTokens: true,
        },
      },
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
      roles: {
        orderBy: { key: "asc" },
        select: { id: true, key: true, name: true },
      },
      memberships: {
        where: { user: { isPlatformAdmin: false } },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          status: true,
          createdAt: true,
          role: { select: { id: true, key: true, name: true } },
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              isActive: true,
              isPlatformAdmin: true,
              lastLoginAt: true,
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
    themeKey: normalizeThemeKey(tenant.siteSetting?.themeKey),
    themeTokens: parseThemeTokens(tenant.siteSetting?.themeTokens),
    vercelMode: env.VERCEL_DOMAINS_MODE,
    accessUrls: computeAccessUrlsForTenant(tenant.slug, tenant.domains),
  };
}

export async function provisionTenantFromBackoffice(
  ctx: PlatformAuthContext | AuthContext,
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
  ctx: PlatformAuthContext | AuthContext,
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

  const currentImpersonatedTenantId =
    "impersonatedTenantId" in ctx ? ctx.impersonatedTenantId : ctx.tenantId;
  if (parsed.data.status === TenantStatus.SUSPENDED && current.id === currentImpersonatedTenantId) {
    throw new AppDomainError(
      "CANNOT_SUSPEND_CURRENT_TENANT",
      "Não é possível suspender o tenant da sua sessão ativa atual.",
      409,
    );
  }

  let normalizedSlug: string | undefined;
  if (parsed.data.slug !== undefined) {
    normalizedSlug = normalizeSlug(parsed.data.slug);
    if (normalizedSlug.length < 2) {
      throw new AppDomainError("VALIDATION_ERROR", "Slug inválido para o tenant.", 400);
    }
    if (isReservedTenantSlug(normalizedSlug)) {
      throw new AppDomainError(
        "RESERVED_SLUG",
        `O slug "${normalizedSlug}" é reservado pela plataforma.`,
        400,
      );
    }
    const slugConflict = await prisma.tenant.findFirst({
      where: { slug: normalizedSlug, id: { not: current.id } },
      select: { id: true },
    });
    if (slugConflict) {
      throw new AppDomainError(
        "SLUG_IN_USE",
        `Já existe outro tenant utilizando o slug "${normalizedSlug}".`,
        409,
      );
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const next = await tx.tenant.update({
      where: { id: current.id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(normalizedSlug !== undefined ? { slug: normalizedSlug } : {}),
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
        ...(parsed.data.planKey !== undefined ? { planKey: parsed.data.planKey } : {}),
        ...(parsed.data.allowCustomDomains !== undefined
          ? { allowCustomDomains: parsed.data.allowCustomDomains }
          : {}),
        ...(parsed.data.locale !== undefined ? { locale: parsed.data.locale } : {}),
        ...(parsed.data.timezone !== undefined ? { timezone: parsed.data.timezone } : {}),
      },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        planKey: true,
        allowCustomDomains: true,
        locale: true,
        timezone: true,
      },
    });

    if (parsed.data.themeKey !== undefined || parsed.data.themeTokens !== undefined) {
      const tokensValue =
        parsed.data.themeTokens === undefined
          ? undefined
          : parsed.data.themeTokens === null || Object.keys(parsed.data.themeTokens).length === 0
            ? Prisma.DbNull
            : (parsed.data.themeTokens as unknown as Prisma.InputJsonValue);

      await tx.siteSetting.upsert({
        where: { tenantId: current.id },
        update: {
          ...(parsed.data.themeKey !== undefined ? { themeKey: parsed.data.themeKey } : {}),
          ...(tokensValue !== undefined ? { themeTokens: tokensValue } : {}),
        },
        create: {
          tenantId: current.id,
          brandName: next.name,
          themeKey: parsed.data.themeKey ?? "industrial-default",
          ...(tokensValue !== undefined ? { themeTokens: tokensValue } : {}),
        },
      });
    }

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
    metadata: {
      ...parsed.data,
      ...(normalizedSlug !== undefined ? { slug: normalizedSlug } : {}),
    },
  });

  return updated;
}

export async function deleteTenantFromBackoffice(
  ctx: PlatformAuthContext | AuthContext,
  tenantId: string,
  rawInput: z.input<typeof deleteBackofficeTenantSchema>,
  ipAddress?: string | null,
) {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }

  const parsed = deleteBackofficeTenantSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Confirmação de slug inválida.",
      400,
    );
  }

  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: {
      id: true,
      name: true,
      slug: true,
      domains: { select: { id: true, hostname: true } },
      memberships: { select: { userId: true } },
    },
  });
  if (!tenant) {
    throw new AppDomainError("NOT_FOUND", "Tenant não encontrado.", 404);
  }

  if (parsed.data.confirmSlug !== tenant.slug) {
    throw new AppDomainError(
      "SLUG_CONFIRMATION_MISMATCH",
      `Digite exatamente "${tenant.slug}" para confirmar a exclusão permanente.`,
      400,
    );
  }

  // Best-effort cleanup of custom domains in Vercel before removing database records.
  for (const domain of tenant.domains) {
    await removeDomainFromVercel(domain.hostname).catch(() => undefined);
  }

  const memberUserIds = Array.from(new Set(tenant.memberships.map((m) => m.userId)));

  await prisma.$transaction(async (tx) => {
    await tx.session.updateMany({
      where: { id: ctx.sessionId, activeTenantId: tenant.id },
      data: { scope: SessionScope.PLATFORM, activeTenantId: null },
    });

    await tx.session.updateMany({
      where: {
        activeTenantId: tenant.id,
        revokedAt: null,
        id: { not: ctx.sessionId },
      },
      data: { revokedAt: new Date(), activeTenantId: null },
    });

    // Clear FK-restricted links before cascading tenant deletion.
    await tx.membership.deleteMany({ where: { tenantId: tenant.id } });
    await tx.product.deleteMany({ where: { tenantId: tenant.id } });
    await tx.productCategory.updateMany({
      where: { tenantId: tenant.id },
      data: { parentId: null },
    });
    await tx.productCategory.deleteMany({ where: { tenantId: tenant.id } });
    await tx.page.updateMany({
      where: { tenantId: tenant.id },
      data: { publishedRevisionId: null },
    });

    await tx.tenant.delete({ where: { id: tenant.id } });

    if (memberUserIds.length > 0) {
      await tx.user.deleteMany({
        where: {
          id: { in: memberUserIds },
          isPlatformAdmin: false,
          memberships: { none: {} },
        },
      });
    }
  });

  await recordAuditLog({
    tenantId: null,
    actorUserId: ctx.userId,
    action: "backoffice.tenant.delete",
    resource: "tenant",
    resourceId: tenant.id,
    ipAddress: ipAddress ?? null,
    metadata: {
      slug: tenant.slug,
      name: tenant.name,
      removedDomains: tenant.domains.map((d) => d.hostname),
    },
  });

  return { deletedTenantId: tenant.id, slug: tenant.slug };
}

export async function listBackofficeTenantUsers(
  ctx: PlatformAuthContext | AuthContext,
  tenantId: string,
) {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }

  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: {
      id: true,
      roles: {
        orderBy: { key: "asc" },
        select: { id: true, key: true, name: true },
      },
      memberships: {
        where: { user: { isPlatformAdmin: false } },
        orderBy: [{ status: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          status: true,
          createdAt: true,
          role: { select: { id: true, key: true, name: true } },
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              isActive: true,
              isPlatformAdmin: true,
              lastLoginAt: true,
            },
          },
        },
      },
    },
  });

  if (!tenant) {
    throw new AppDomainError("NOT_FOUND", "Tenant não encontrado.", 404);
  }

  return {
    roles: tenant.roles,
    memberships: tenant.memberships,
  };
}

export async function createBackofficeTenantUser(
  ctx: PlatformAuthContext | AuthContext,
  tenantId: string,
  rawInput: z.input<typeof createBackofficeTenantUserSchema>,
  ipAddress?: string | null,
) {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }

  const parsed = createBackofficeTenantUserSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para criar usuário do tenant.",
      400,
    );
  }

  const email = parsed.data.email.toLowerCase();

  const [tenant, role] = await Promise.all([
    prisma.tenant.findUnique({ where: { id: tenantId }, select: { id: true, slug: true } }),
    prisma.role.findFirst({
      where: { id: parsed.data.roleId, tenantId },
      select: { id: true, key: true, name: true },
    }),
  ]);
  if (!tenant) {
    throw new AppDomainError("NOT_FOUND", "Tenant não encontrado.", 404);
  }
  if (!role) {
    throw new AppDomainError("INVALID_ROLE", "Papel não encontrado neste tenant.", 400);
  }

  const membership = await prisma.$transaction(async (tx) => {
    let user = await tx.user.findUnique({
      where: { email },
      select: { id: true, isPlatformAdmin: true },
    });

    if (!user) {
      user = await tx.user.create({
        data: {
          name: parsed.data.name,
          email,
          passwordHash: hashPassword(parsed.data.password),
          isActive: true,
        },
        select: { id: true, isPlatformAdmin: true },
      });
    } else {
      if (user.isPlatformAdmin) {
        throw new AppDomainError(
          "PLATFORM_ADMIN_PROTECTED",
          "Super Admins da plataforma não podem ser vinculados como usuários de tenant.",
          409,
        );
      }

      const existingMembership = await tx.membership.findUnique({
        where: { userId_tenantId: { userId: user.id, tenantId: tenant.id } },
        select: { id: true },
      });
      if (existingMembership) {
        throw new AppDomainError(
          "MEMBER_EXISTS",
          "Este e-mail já possui vínculo neste tenant.",
          409,
        );
      }

      throw new AppDomainError(
        "EMAIL_UNAVAILABLE",
        "Este e-mail já pertence a outra conta isolada na plataforma.",
        409,
      );
    }

    return tx.membership.create({
      data: {
        tenantId: tenant.id,
        userId: user.id,
        roleId: role.id,
        status: MembershipStatus.ACTIVE,
      },
      select: {
        id: true,
        status: true,
        createdAt: true,
        role: { select: { id: true, key: true, name: true } },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            isActive: true,
            isPlatformAdmin: true,
            lastLoginAt: true,
          },
        },
      },
    });
  });

  await recordAuditLog({
    tenantId: tenant.id,
    actorUserId: ctx.userId,
    action: "backoffice.tenant_users.create",
    resource: "membership",
    resourceId: membership.id,
    ipAddress: ipAddress ?? null,
    metadata: {
      targetEmail: membership.user.email,
      roleKey: membership.role.key,
    },
  });

  return membership;
}

export async function updateBackofficeTenantUser(
  ctx: PlatformAuthContext | AuthContext,
  tenantId: string,
  membershipId: string,
  rawInput: z.input<typeof updateBackofficeTenantUserSchema>,
  ipAddress?: string | null,
) {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }

  const parsed = updateBackofficeTenantUserSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para atualizar usuário.",
      400,
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const current = await tx.membership.findFirst({
      where: { id: membershipId, tenantId },
      select: {
        id: true,
        status: true,
        userId: true,
        roleId: true,
        role: { select: { id: true, key: true, name: true } },
        user: { select: { id: true, email: true, name: true, isPlatformAdmin: true } },
      },
    });

    if (!current || current.user.isPlatformAdmin) {
      throw new AppDomainError("NOT_FOUND", "Usuário não encontrado neste tenant.", 404);
    }

    let targetRole = current.role;
    if (parsed.data.roleId && parsed.data.roleId !== current.roleId) {
      const foundRole = await tx.role.findFirst({
        where: { id: parsed.data.roleId, tenantId },
        select: { id: true, key: true, name: true },
      });
      if (!foundRole) {
        throw new AppDomainError("INVALID_ROLE", "Papel não encontrado neste tenant.", 400);
      }
      targetRole = foundRole;
    }

    const nextStatus = parsed.data.status ?? current.status;
    const isCurrentlyActiveAdmin =
      current.status === MembershipStatus.ACTIVE && current.role.key === "TENANT_ADMIN";
    const willRemainActiveAdmin =
      nextStatus === MembershipStatus.ACTIVE && targetRole.key === "TENANT_ADMIN";

    if (isCurrentlyActiveAdmin && !willRemainActiveAdmin) {
      const activeAdminsCount = await tx.membership.count({
        where: {
          tenantId,
          status: MembershipStatus.ACTIVE,
          role: { key: "TENANT_ADMIN" },
          user: { isActive: true, isPlatformAdmin: false },
        },
      });
      if (activeAdminsCount <= 1) {
        throw new AppDomainError(
          "LAST_ADMIN_PROTECTED",
          "Não é possível rebaixar ou suspender o último Administrador ativo deste tenant.",
          409,
        );
      }
    }

    const externalMemberships = await tx.membership.count({
      where: { userId: current.userId, tenantId: { not: tenantId } },
    });

    if (externalMemberships === 0 && (parsed.data.name || parsed.data.password)) {
      await tx.user.update({
        where: { id: current.userId },
        data: {
          ...(parsed.data.name ? { name: parsed.data.name } : {}),
          ...(parsed.data.password ? { passwordHash: hashPassword(parsed.data.password) } : {}),
        },
      });
    } else if (parsed.data.password && externalMemberships > 0) {
      await tx.user.update({
        where: { id: current.userId },
        data: { passwordHash: hashPassword(parsed.data.password) },
      });
    }

    const nextMembership = await tx.membership.update({
      where: { id: current.id },
      data: {
        roleId: targetRole.id,
        status: nextStatus,
      },
      select: {
        id: true,
        status: true,
        createdAt: true,
        role: { select: { id: true, key: true, name: true } },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            isActive: true,
            isPlatformAdmin: true,
            lastLoginAt: true,
          },
        },
      },
    });

    if (nextStatus !== MembershipStatus.ACTIVE || parsed.data.password) {
      await tx.session.updateMany({
        where: { userId: current.userId, activeTenantId: tenantId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    return nextMembership;
  });

  await recordAuditLog({
    tenantId,
    actorUserId: ctx.userId,
    action: "backoffice.tenant_users.update",
    resource: "membership",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
    metadata: {
      targetEmail: updated.user.email,
      roleKey: updated.role.key,
      status: updated.status,
      passwordReset: Boolean(parsed.data.password),
    },
  });

  return updated;
}

export async function deleteBackofficeTenantUser(
  ctx: PlatformAuthContext | AuthContext,
  tenantId: string,
  membershipId: string,
  ipAddress?: string | null,
) {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }

  const deleted = await prisma.$transaction(async (tx) => {
    const current = await tx.membership.findFirst({
      where: { id: membershipId, tenantId },
      select: {
        id: true,
        status: true,
        userId: true,
        role: { select: { key: true } },
        user: { select: { email: true, isPlatformAdmin: true } },
      },
    });

    if (!current || current.user.isPlatformAdmin) {
      throw new AppDomainError("NOT_FOUND", "Usuário não encontrado neste tenant.", 404);
    }

    if (current.status === MembershipStatus.ACTIVE && current.role.key === "TENANT_ADMIN") {
      const activeAdminsCount = await tx.membership.count({
        where: {
          tenantId,
          status: MembershipStatus.ACTIVE,
          role: { key: "TENANT_ADMIN" },
          user: { isActive: true, isPlatformAdmin: false },
        },
      });
      if (activeAdminsCount <= 1) {
        throw new AppDomainError(
          "LAST_ADMIN_PROTECTED",
          "Não é possível remover o último Administrador ativo deste tenant.",
          409,
        );
      }
    }

    await tx.session.updateMany({
      where: { userId: current.userId, activeTenantId: tenantId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await tx.membership.delete({ where: { id: current.id } });

    const remainingMemberships = await tx.membership.count({
      where: { userId: current.userId },
    });
    if (remainingMemberships === 0) {
      await tx.user.delete({ where: { id: current.userId } });
    }

    return current;
  });

  await recordAuditLog({
    tenantId,
    actorUserId: ctx.userId,
    action: "backoffice.tenant_users.delete",
    resource: "membership",
    resourceId: deleted.id,
    ipAddress: ipAddress ?? null,
    metadata: {
      targetEmail: deleted.user.email,
      roleKey: deleted.role.key,
    },
  });

  return { deletedMembershipId: deleted.id };
}

export async function enterTenantAsPlatformAdmin(
  ctx: PlatformAuthContext | AuthContext,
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

  await prisma.session.update({
    where: { id: ctx.sessionId },
    data: {
      scope: SessionScope.PLATFORM_IMPERSONATION,
      activeTenantId: tenant.id,
    },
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
    metadata: {
      fromTenantId: "impersonatedTenantId" in ctx ? ctx.impersonatedTenantId : ctx.tenantId,
      toTenantSlug: tenant.slug,
      scope: SessionScope.PLATFORM_IMPERSONATION,
    },
  });

  return {
    accessToken,
    tenant,
    redirectUrl: `/${tenant.slug}/admin`,
  };
}

export async function exitTenantImpersonation(ctx: PlatformAuthContext, ipAddress?: string | null) {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }

  const previousTenantId = ctx.impersonatedTenantId;

  await prisma.session.update({
    where: { id: ctx.sessionId },
    data: {
      scope: SessionScope.PLATFORM,
      activeTenantId: null,
    },
  });

  const accessToken = await signAccessToken({
    userId: ctx.userId,
    sessionId: ctx.sessionId,
  });

  if (previousTenantId) {
    await recordAuditLog({
      tenantId: previousTenantId,
      actorUserId: ctx.userId,
      action: "backoffice.exit_tenant",
      resource: "tenant",
      resourceId: previousTenantId,
      ipAddress: ipAddress ?? null,
      metadata: {
        scope: SessionScope.PLATFORM,
      },
    });
  }

  return {
    accessToken,
    previousTenantId,
  };
}
