import { createHash, randomBytes } from "node:crypto";
import { SessionScope } from "@prisma/client";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { ACCESS_COOKIE_NAME, REFRESH_TOKEN_MAX_AGE_SECONDS } from "@/lib/security/cookies";
import { signAccessToken, verifyAccessToken } from "@/lib/security/jwt";
import { verifyPassword } from "@/lib/security/password";
import { recordAuditLog } from "@/modules/audit/service";
import { PERMISSIONS, type PermissionKey } from "@/modules/auth/permissions";
import type {
  AuthContext,
  LoginResult,
  PlatformAuthContext,
  PlatformLoginResult,
  RefreshResult,
} from "@/modules/auth/types";
import { getPublicTenantContext } from "@/modules/tenants/resolve-tenant";

const GENERIC_LOGIN_ERROR = "Credenciais inválidas.";
const DUMMY_PASSWORD_HASH =
  "$argon2id$v=19$m=19456,t=2,p=1$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";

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
    scope: "TENANT",
    isImpersonating: false,
    tenantId: membership.tenant.id,
    tenantSlug: membership.tenant.slug,
    tenantName: membership.tenant.name,
    roleKey: membership.role.key,
    roleName: membership.role.name,
    permissions: membership.role.rolePermissions.map((rp) => rp.permission.key as PermissionKey),
  };
}

async function loadImpersonationContext(params: {
  userId: string;
  email: string;
  name: string;
  isPlatformAdmin: boolean;
  sessionId: string;
  tenantId: string;
}): Promise<AuthContext | null> {
  if (!params.isPlatformAdmin) {
    return null;
  }

  const tenant = await prisma.tenant.findUnique({
    where: { id: params.tenantId },
    select: { id: true, slug: true, name: true, status: true },
  });

  if (!tenant || tenant.status !== "ACTIVE") {
    return null;
  }

  return {
    userId: params.userId,
    email: params.email,
    name: params.name,
    isPlatformAdmin: true,
    sessionId: params.sessionId,
    scope: "PLATFORM_IMPERSONATION",
    isImpersonating: true,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    tenantName: tenant.name,
    roleKey: "TENANT_ADMIN",
    roleName: "Suporte Super Admin",
    permissions: PERMISSIONS.map((p) => p.key),
  };
}

/**
 * Authenticates a Platform Super Admin into `/backoffice` without requiring any tenant Membership.
 */
export async function loginPlatformAdmin(input: {
  email: string;
  password: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<PlatformLoginResult> {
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
    },
  });

  const passwordValid = verifyPassword(input.password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);

  if (!user || !user.isActive || !user.isPlatformAdmin || !passwordValid) {
    await recordAuditLog({
      actorUserId: user?.id ?? null,
      action: "auth.platform_login_failed",
      resource: "session",
      ipAddress: input.ipAddress ?? null,
      metadata: {
        reason: user && !user.isPlatformAdmin ? "not_platform_admin" : "invalid_credentials",
      },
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
        scope: SessionScope.PLATFORM,
        activeTenantId: null,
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

  const accessToken = await signAccessToken({
    userId: user.id,
    sessionId: session.id,
  });

  await recordAuditLog({
    tenantId: null,
    actorUserId: user.id,
    action: "auth.platform_login_success",
    resource: "session",
    resourceId: session.id,
    ipAddress: input.ipAddress ?? null,
  });

  return {
    ok: true,
    accessToken,
    refreshToken,
    context: {
      userId: user.id,
      email: user.email,
      name: user.name,
      isPlatformAdmin: true,
      sessionId: session.id,
      scope: "PLATFORM",
      impersonatedTenantId: null,
    },
  };
}

/**
 * Authenticates a tenant user with email/password, creates a persisted rotating session, and logs the event.
 * When `requiredTenantId` is provided, authentication is strictly bound to an active Membership in that tenant
 * and Platform Super Admin accounts are rejected (they authenticate via /backoffice/login).
 */
export async function loginWithPassword(input: {
  email: string;
  password: string;
  requiredTenantId?: string | null;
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

  const passwordValid = verifyPassword(input.password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);

  if (!user || !user.isActive || !passwordValid) {
    await recordAuditLog({
      tenantId: input.requiredTenantId ?? null,
      actorUserId: user?.id ?? null,
      action: "auth.login_failed",
      resource: "session",
      ipAddress: input.ipAddress ?? null,
      metadata: { reason: "invalid_credentials" },
    });
    return { ok: false, message: GENERIC_LOGIN_ERROR };
  }

  if (input.requiredTenantId && user.isPlatformAdmin) {
    await recordAuditLog({
      tenantId: input.requiredTenantId,
      actorUserId: user.id,
      action: "auth.login_failed",
      resource: "session",
      ipAddress: input.ipAddress ?? null,
      metadata: { reason: "platform_admin_must_use_backoffice" },
    });
    return { ok: false, message: GENERIC_LOGIN_ERROR };
  }

  const preferredMembership = input.requiredTenantId
    ? user.memberships.find((m) => m.tenantId === input.requiredTenantId)
    : (user.memberships.find((m) => m.tenant.slug === "moinhomaquinas") ?? user.memberships[0]);

  if (!preferredMembership) {
    await recordAuditLog({
      tenantId: input.requiredTenantId ?? null,
      actorUserId: user.id,
      action: "auth.login_failed",
      resource: "session",
      ipAddress: input.ipAddress ?? null,
      metadata: {
        reason: input.requiredTenantId ? "no_membership_for_tenant" : "no_active_membership",
      },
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
        scope: SessionScope.TENANT,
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
  expectedTenantId?: string | null;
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
      scope: true,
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

  if (
    session.expiresAt <= new Date() ||
    !session.user.isActive ||
    session.scope === SessionScope.PLATFORM ||
    !session.activeTenantId
  ) {
    if (session.scope !== SessionScope.PLATFORM) {
      await prisma.session.update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      });
    }
    return null;
  }

  if (input.expectedTenantId && session.activeTenantId !== input.expectedTenantId) {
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

  const context =
    session.scope === SessionScope.PLATFORM_IMPERSONATION
      ? await loadImpersonationContext({
          userId: session.user.id,
          email: session.user.email,
          name: session.user.name,
          isPlatformAdmin: session.user.isPlatformAdmin,
          sessionId: session.id,
          tenantId: session.activeTenantId,
        })
      : await loadMembershipContext({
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
 * Resolves any active session metadata (PLATFORM, TENANT, or PLATFORM_IMPERSONATION) from a token,
 * primarily used for safe logout across scopes.
 */
export async function getAnySessionFromToken(accessToken: string): Promise<{
  sessionId: string;
  userId: string;
  activeTenantId: string | null;
  scope: SessionScope;
  isPlatformAdmin: boolean;
} | null> {
  const payload = await verifyAccessToken(accessToken);
  if (!payload) {
    return null;
  }

  const session = await prisma.session.findUnique({
    where: { id: payload.sessionId },
    select: {
      id: true,
      userId: true,
      scope: true,
      activeTenantId: true,
      expiresAt: true,
      revokedAt: true,
      user: {
        select: {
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
    !session.user.isActive
  ) {
    return null;
  }

  return {
    sessionId: session.id,
    userId: session.userId,
    activeTenantId: session.activeTenantId,
    scope: session.scope,
    isPlatformAdmin: session.user.isPlatformAdmin,
  };
}

/**
 * Resolves and validates a PlatformAuthContext from a signed access JWT (works with 0 tenant memberships).
 */
export async function getPlatformAuthContextFromToken(
  accessToken: string,
): Promise<PlatformAuthContext | null> {
  const payload = await verifyAccessToken(accessToken);
  if (!payload) {
    return null;
  }

  const session = await prisma.session.findUnique({
    where: { id: payload.sessionId },
    select: {
      id: true,
      userId: true,
      scope: true,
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
    !session.user.isPlatformAdmin ||
    (session.scope !== SessionScope.PLATFORM &&
      session.scope !== SessionScope.PLATFORM_IMPERSONATION)
  ) {
    return null;
  }

  return {
    userId: session.user.id,
    email: session.user.email,
    name: session.user.name,
    isPlatformAdmin: true,
    sessionId: session.id,
    scope:
      session.scope === SessionScope.PLATFORM_IMPERSONATION ? "PLATFORM_IMPERSONATION" : "PLATFORM",
    impersonatedTenantId:
      session.scope === SessionScope.PLATFORM_IMPERSONATION ? session.activeTenantId : null,
  };
}

/**
 * Reads the current request's access cookie and resolves its PlatformAuthContext (for /backoffice).
 */
export async function getCurrentPlatformAuthContext(): Promise<PlatformAuthContext | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }
  return getPlatformAuthContextFromToken(token);
}

/**
 * Resolves and validates an AuthContext from a signed access JWT and active DB session.
 */
export async function getAuthContextFromToken(
  accessToken: string,
  options?: { expectedTenantId?: string | null },
): Promise<AuthContext | null> {
  const payload = await verifyAccessToken(accessToken);
  if (!payload) {
    return null;
  }

  const session = await prisma.session.findUnique({
    where: { id: payload.sessionId },
    select: {
      id: true,
      userId: true,
      scope: true,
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
    session.scope === SessionScope.PLATFORM ||
    !session.activeTenantId
  ) {
    return null;
  }

  if (options?.expectedTenantId && session.activeTenantId !== options.expectedTenantId) {
    return null;
  }

  if (session.scope === SessionScope.PLATFORM_IMPERSONATION) {
    return loadImpersonationContext({
      userId: session.user.id,
      email: session.user.email,
      name: session.user.name,
      isPlatformAdmin: session.user.isPlatformAdmin,
      sessionId: session.id,
      tenantId: session.activeTenantId,
    });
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
 * Reads the current request's access cookie and resolves its authenticated tenant context,
 * strictly enforcing that the session's activeTenantId matches the request's resolved tenant.
 */
export async function getCurrentAuthContext(options?: {
  expectedTenantId?: string | null;
}): Promise<AuthContext | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  let expectedTenantId = options?.expectedTenantId;
  if (expectedTenantId === undefined) {
    const requestTenant = await getPublicTenantContext();
    if (!requestTenant) {
      return null;
    }
    expectedTenantId = requestTenant.tenantId;
  }

  return getAuthContextFromToken(token, { expectedTenantId });
}
