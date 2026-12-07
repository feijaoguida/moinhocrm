import type { Prisma, PrismaClient } from "@prisma/client";

export interface DetachSuperAdminResult {
  superAdminCount: number;
  detachedMembershipsCount: number;
  revokedSessionsCount: number;
}

/**
 * Idempotently removes any tenant Membership rows held by Platform Super Admins
 * and revokes any legacy TENANT-scoped sessions for those accounts so Super Admins
 * remain strictly decoupled from client tenants.
 */
export async function detachSuperAdminMemberships(
  db: PrismaClient,
): Promise<DetachSuperAdminResult> {
  const superAdmins = await db.user.findMany({
    where: { isPlatformAdmin: true },
    select: { id: true, email: true },
  });

  if (superAdmins.length === 0) {
    return {
      superAdminCount: 0,
      detachedMembershipsCount: 0,
      revokedSessionsCount: 0,
    };
  }

  const superAdminIds = superAdmins.map((u) => u.id);

  const result = await db.$transaction(async (tx) => {
    const deletedMemberships = await tx.membership.deleteMany({
      where: { userId: { in: superAdminIds } },
    });

    const revokedSessions = await tx.session.updateMany({
      where: {
        userId: { in: superAdminIds },
        activeTenantId: { not: null },
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });

    if (deletedMemberships.count > 0) {
      await tx.auditLog.create({
        data: {
          tenantId: null,
          action: "platform.superadmin_memberships_detached",
          resource: "membership",
          metadata: {
            superAdminEmails: superAdmins.map((u) => u.email),
            detachedMembershipsCount: deletedMemberships.count,
            revokedSessionsCount: revokedSessions.count,
          } as Prisma.InputJsonValue,
        },
      });
    }

    return {
      superAdminCount: superAdmins.length,
      detachedMembershipsCount: deletedMemberships.count,
      revokedSessionsCount: revokedSessions.count,
    };
  });

  return result;
}
