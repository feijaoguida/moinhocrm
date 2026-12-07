import { MembershipStatus } from "@prisma/client";
import { z } from "zod";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/security/password";
import { recordAuditLog } from "@/modules/audit/service";
import type { AuthContext } from "@/modules/auth/types";

export const createTenantUserInputSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do usuário.").max(120),
  email: z.string().trim().email("Informe um e-mail válido.").max(160),
  password: z.string().min(8, "A senha deve ter no mínimo 8 caracteres.").max(120),
  roleId: z.string().trim().min(1, "Selecione um papel."),
});

export const updateTenantMemberInputSchema = z.object({
  roleId: z.string().trim().min(1).optional(),
  status: z.nativeEnum(MembershipStatus).optional(),
  isActive: z.boolean().optional(),
  name: z.string().trim().min(2).max(120).optional(),
});

/**
 * Lists all members belonging to the active tenant.
 */
export async function listTenantMembers(tenantId: string) {
  return prisma.membership.findMany({
    where: {
      tenantId,
      user: { isPlatformAdmin: false },
    },
    orderBy: [{ status: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          isActive: true,
          lastLoginAt: true,
        },
      },
      role: {
        select: {
          id: true,
          key: true,
          name: true,
          description: true,
        },
      },
    },
  });
}

/**
 * Lists available RBAC roles for the active tenant.
 */
export async function listTenantRoles(tenantId: string) {
  return prisma.role.findMany({
    where: { tenantId },
    orderBy: [{ isSystem: "desc" }, { name: "asc" }],
    select: {
      id: true,
      key: true,
      name: true,
      description: true,
      isSystem: true,
    },
  });
}

/**
 * Creates a user (or links an existing user) to the active tenant with a tenant-scoped role.
 */
export async function createTenantUser(
  ctx: AuthContext,
  rawInput: z.input<typeof createTenantUserInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = createTenantUserInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para criação de usuário.",
      400,
    );
  }

  const email = parsed.data.email.toLowerCase();

  const role = await prisma.role.findFirst({
    where: { id: parsed.data.roleId, tenantId: ctx.tenantId },
    select: { id: true, key: true, name: true },
  });
  if (!role) {
    throw new AppDomainError("INVALID_ROLE", "Papel não encontrado neste tenant.", 400);
  }

  const membership = await prisma.$transaction(async (tx) => {
    let user = await tx.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, isPlatformAdmin: true },
    });

    if (!user) {
      user = await tx.user.create({
        data: {
          name: parsed.data.name,
          email,
          passwordHash: hashPassword(parsed.data.password),
          isActive: true,
        },
        select: { id: true, name: true, email: true, isPlatformAdmin: true },
      });
    } else {
      const existingMembership = await tx.membership.findUnique({
        where: {
          userId_tenantId: {
            userId: user.id,
            tenantId: ctx.tenantId,
          },
        },
        select: { id: true },
      });
      if (existingMembership) {
        throw new AppDomainError(
          "MEMBER_EXISTS",
          "Este e-mail já possui vínculo ativo ou suspenso neste domínio.",
          409,
        );
      }

      // Enforce strict domain/platform isolation: tenant admins cannot attach platform admins or users from other tenants.
      throw new AppDomainError(
        "EMAIL_UNAVAILABLE",
        "Este e-mail não está disponível para criação de usuário neste domínio.",
        409,
      );
    }

    return tx.membership.create({
      data: {
        tenantId: ctx.tenantId,
        userId: user.id,
        roleId: role.id,
        status: MembershipStatus.ACTIVE,
      },
      select: {
        id: true,
        status: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            isActive: true,
            lastLoginAt: true,
          },
        },
        role: {
          select: {
            id: true,
            key: true,
            name: true,
          },
        },
      },
    });
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "users.create",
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

/**
 * Updates a tenant membership (role or status) while preventing lockout of the last TENANT_ADMIN.
 */
export async function updateTenantMember(
  ctx: AuthContext,
  membershipId: string,
  rawInput: z.input<typeof updateTenantMemberInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = updateTenantMemberInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError("VALIDATION_ERROR", "Dados inválidos para atualizar membro.", 400);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const current = await tx.membership.findFirst({
      where: { id: membershipId, tenantId: ctx.tenantId },
      select: {
        id: true,
        status: true,
        userId: true,
        roleId: true,
        role: { select: { id: true, key: true, name: true } },
        user: { select: { id: true, email: true, name: true, isPlatformAdmin: true } },
      },
    });

    if (!current) {
      throw new AppDomainError("NOT_FOUND", "Membro não encontrado neste tenant.", 404);
    }

    if (current.user.isPlatformAdmin) {
      throw new AppDomainError(
        "PLATFORM_ADMIN_PROTECTED",
        "Usuários globais da plataforma não pertencem a este domínio.",
        403,
      );
    }

    let targetRole = current.role;
    if (parsed.data.roleId && parsed.data.roleId !== current.roleId) {
      const foundRole = await tx.role.findFirst({
        where: { id: parsed.data.roleId, tenantId: ctx.tenantId },
        select: { id: true, key: true, name: true },
      });
      if (!foundRole) {
        throw new AppDomainError("INVALID_ROLE", "Papel não encontrado neste tenant.", 400);
      }
      targetRole = foundRole;
    }

    const nextStatus =
      parsed.data.status ??
      (parsed.data.isActive !== undefined
        ? parsed.data.isActive
          ? MembershipStatus.ACTIVE
          : MembershipStatus.SUSPENDED
        : current.status);

    const isCurrentlyActiveAdmin =
      current.status === MembershipStatus.ACTIVE && current.role.key === "TENANT_ADMIN";
    const willRemainActiveAdmin =
      nextStatus === MembershipStatus.ACTIVE && targetRole.key === "TENANT_ADMIN";

    if (isCurrentlyActiveAdmin && !willRemainActiveAdmin) {
      const activeAdminsCount = await tx.membership.count({
        where: {
          tenantId: ctx.tenantId,
          status: MembershipStatus.ACTIVE,
          role: { key: "TENANT_ADMIN" },
          user: { isActive: true },
        },
      });

      if (activeAdminsCount <= 1) {
        throw new AppDomainError(
          "LAST_ADMIN_PROTECTED",
          "Não é possível remover ou suspender o último Administrador ativo do tenant.",
          409,
        );
      }
    }

    if (parsed.data.name) {
      const externalMemberships = await tx.membership.count({
        where: { userId: current.userId, tenantId: { not: ctx.tenantId } },
      });
      if (externalMemberships === 0) {
        await tx.user.update({
          where: { id: current.userId },
          data: { name: parsed.data.name },
        });
      }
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
        updatedAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            isActive: true,
            lastLoginAt: true,
          },
        },
        role: {
          select: {
            id: true,
            key: true,
            name: true,
          },
        },
      },
    });

    if (nextStatus !== MembershipStatus.ACTIVE) {
      await tx.session.updateMany({
        where: {
          userId: current.userId,
          activeTenantId: ctx.tenantId,
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
    }

    return nextMembership;
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "users.update",
    resource: "membership",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
    metadata: {
      targetEmail: updated.user.email,
      roleKey: updated.role.key,
      status: updated.status,
    },
  });

  return updated;
}
