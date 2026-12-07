import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { ACCESS_COOKIE_NAME, REFRESH_TOKEN_MAX_AGE_SECONDS } from "@/lib/security/cookies";
import { signAccessToken, verifyAccessToken } from "@/lib/security/jwt";
import { verifyPassword } from "@/lib/security/password";
import { recordAuditLog } from "@/modules/audit/service";
import type { PermissionKey } from "@/modules/auth/permissions";
import type { AuthContext, LoginResult, RefreshResult } from "@/modules/auth/types";

const GENERIC_LOGIN_ERROR = "Credenciais inválidas.";

function hashRefreshToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

function generateRefreshToken(): string {
  return randomBytes(32).toString("hex");
}

function nextRefreshExpiration(): Date {
  return new Date(Date.now() + REFRESH_TOKEN_MAX_AGE_SECONDS * 1000);
}

async function loadMembershipContext(params: {
  userId: string;
  email: string;
  name: string;
  isPlatformAdmin: boolean;
  sessionId: string;
  tenantId: string;
}): Promise<AuthContext | null> {
  const membership = await prisma.membership.findUnique({
    where: {
      userId_tenantId: {
        userId: params.userId,
        tenantId: params.tenantId,
      },
    },
    select: {
      status: true,
      tenant: {
        select: {
          id: true,
          slug: true,
          name: true,
          status: true,
        },
      },
      role: {
        select: {
          key: true,
          name: true,
          rolePermissions: {
            select: {
              permission: {
                select: {
                  key: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!membership || membership.status !== "ACTIVE" || membership.tenant.status !== "ACTIVE") {
    return null;
  }

  return {
    userId: params.userId,
    email: params.email,
    name: params.name,
    isPlatformAdmin: params.isPlatformAdmin,
    sessionId: params.sessionId,
    tenantId: membership.tenant.id,
    tenantSlug: membership.tenant.slug,
    tenantName: membership.tenant.name,
    roleKey: membership.role.key,
    roleName: membership.role.name,
    permissions: membership.role.rolePermissions.map((rp) => rp.permission.key as PermissionKey),
  };
}

/**
 * Authenticates a user with email/password, creates a persisted rotating session, and logs the event.
 */
export async function loginWithPassword(input: {
  email: string;
  password: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<LoginResult> {
  const normalizedEmail = input.email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: {
      id: true,
      email: true,
      name: true,
      passwordHash: true,
      isActive: true,
      isPlatformAdmin: true,
      memberships: {
        where: {
          status: "ACTIVE",
          tenant: {
            status: "ACTIVE",
          },
        },
        orderBy: {
          createdAt: "asc",
        },
        select: {
          tenantId: true,
          tenant: {
            select: {
              slug: true,
            },
          },
        },
      },
    },
  });

  if (!user || !user.isActive || !verifyPassword(input.password, user.passwordHash)) {
    await recordAuditLog({
      actorUserId: user?.id ?? null,
      action: "auth.login_failed",
      resource: "session",
      ipAddress: input.ipAddress ?? null,
      metadata: { reason: "invalid_credentials" },
    });
    return { ok: false, message: GENERIC_LOGIN_ERROR };
  }

  const preferredMembership =
    user.memberships.find((m) => m.tenant.slug === "moinhomaquinas") ?? user.memberships[0];

  if (!preferredMembership) {
    await recordAuditLog({
      actorUserId: user.id,
      action: "auth.login_failed",
      resource: "session",
      ipAddress: input.ipAddress ?? null,
      metadata: { reason: "no_active_membership" },
    });
    return { ok: false, message: GENERIC_LOGIN_ERROR };
  }

  const refreshToken = generateRefreshToken();
  const refreshTokenHash = hashRefreshToken(refreshToken);
  const expiresAt = nextRefreshExpiration();

  const session = await prisma.$transaction(async (tx) => {
    const created = await tx.session.create({
      data: {
        userId: user.id,
        activeTenantId: preferredMembership.tenantId,
        refreshTokenHash,
        expiresAt,
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent?.slice(0, 256) ?? null,
      },
      select: { id: true },
    });

    await tx.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return created;
  });

  const context = await loadMembershipContext({
    userId: user.id,
    email: user.email,
    name: user.name,
    isPlatformAdmin: user.isPlatformAdmin,
    sessionId: session.id,
    tenantId: preferredMembership.tenantId,
  });

  if (!context) {
    return { ok: false, message: GENERIC_LOGIN_ERROR };
  }

  const accessToken = await signAccessToken({
    userId: user.id,
    sessionId: session.id,
  });

  await recordAuditLog({
    tenantId: context.tenantId,
    actorUserId: user.id,
    action: "auth.login",
    resource: "session",
    resourceId: session.id,
    ipAddress: input.ipAddress ?? null,
  });

  return {
    ok: true,
    accessToken,
    refreshToken,
    context,
  };
}

/**
 * Rotates a refresh token atomically and revokes all user sessions on reuse detection.
 */
export async function refreshSession(input: {
  refreshToken: string;
  ipAddress?: string | null;
}): Promise<RefreshResult | null> {
  if (!input.refreshToken) {
    return null;
  }

  const incomingHash = hashRefreshToken(input.refreshToken);
  const session = await prisma.session.findUnique({
    where: { refreshTokenHash: incomingHash },
    select: {
      id: true,
      userId: true,
      activeTenantId: true,
      expiresAt: true,
      revokedAt: true,
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          isActive: true,
          isPlatformAdmin: true,
        },
      },
    },
  });

  if (!session) {
    return null;
  }

  if (session.revokedAt !== null) {
    await prisma.session.updateMany({
      where: {
        userId: session.userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });

    await recordAuditLog({
      tenantId: session.activeTenantId,
      actorUserId: session.userId,
      action: "auth.refresh_reuse_detected",
      resource: "session",
      resourceId: session.id,
      ipAddress: input.ipAddress ?? null,
    });

    return null;
  }

  if (session.expiresAt <= new Date() || !session.user.isActive || !session.activeTenantId) {
    await prisma.session.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });
    return null;
  }

  const nextRefreshToken = generateRefreshToken();
  const nextHash = hashRefreshToken(nextRefreshToken);
  const nextExpiresAt = nextRefreshExpiration();

  const updated = await prisma.session.updateMany({
    where: {
      id: session.id,
      refreshTokenHash: incomingHash,
      revokedAt: null,
    },
    data: {
      refreshTokenHash: nextHash,
      expiresAt: nextExpiresAt,
      ipAddress: input.ipAddress ?? null,
    },
  });

  if (updated.count !== 1) {
    return null;
  }

  const context = await loadMembershipContext({
    userId: session.user.id,
    email: session.user.email,
    name: session.user.name,
    isPlatformAdmin: session.user.isPlatformAdmin,
    sessionId: session.id,
    tenantId: session.activeTenantId,
  });

  if (!context) {
    await prisma.session.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });
    return null;
  }

  const accessToken = await signAccessToken({
    userId: session.user.id,
    sessionId: session.id,
  });

  return {
    accessToken,
    refreshToken: nextRefreshToken,
    context,
  };
}

/**
 * Revokes an active session and records an audit entry.
 */
export async function logoutSession(input: {
  sessionId: string;
  actorUserId?: string | null;
  tenantId?: string | null;
  ipAddress?: string | null;
}): Promise<void> {
  await prisma.session.updateMany({
    where: {
      id: input.sessionId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });

  await recordAuditLog({
    tenantId: input.tenantId ?? null,
    actorUserId: input.actorUserId ?? null,
    action: "auth.logout",
    resource: "session",
    resourceId: input.sessionId,
    ipAddress: input.ipAddress ?? null,
  });
}

/**
 * Resolves and validates an AuthContext from a signed access JWT and active DB session.
 */
export async function getAuthContextFromToken(accessToken: string): Promise<AuthContext | null> {
  const payload = await verifyAccessToken(accessToken);
  if (!payload) {
    return null;
  }

  const session = await prisma.session.findUnique({
    where: { id: payload.sessionId },
    select: {
      id: true,
      userId: true,
      activeTenantId: true,
      expiresAt: true,
      revokedAt: true,
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          isActive: true,
          isPlatformAdmin: true,
        },
      },
    },
  });

  if (
    !session ||
    session.userId !== payload.userId ||
    session.revokedAt !== null ||
    session.expiresAt <= new Date() ||
    !session.user.isActive ||
    !session.activeTenantId
  ) {
    return null;
  }

  return loadMembershipContext({
    userId: session.user.id,
    email: session.user.email,
    name: session.user.name,
    isPlatformAdmin: session.user.isPlatformAdmin,
    sessionId: session.id,
    tenantId: session.activeTenantId,
  });
}

/**
 * Reads the current request's access cookie and resolves its authenticated tenant context.
 */
export async function getCurrentAuthContext(): Promise<AuthContext | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }
  return getAuthContextFromToken(token);
}
