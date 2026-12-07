import { cookies } from "next/headers";
import { ForbiddenError, UnauthorizedError } from "@/lib/http/errors";
import { AppDomainError } from "@/lib/http/route-errors";
import { ACCESS_COOKIE_NAME } from "@/lib/security/cookies";
import type { PermissionKey } from "@/modules/auth/permissions";
import {
  getAnySessionFromToken,
  getAuthContextFromToken,
  getPlatformAuthContextFromToken,
} from "@/modules/auth/service";
import type { AuthContext, PlatformAuthContext } from "@/modules/auth/types";
import { getPublicTenantContext } from "@/modules/tenants/resolve-tenant";

export { ForbiddenError, UnauthorizedError };

/**
 * Checks whether an authenticated context holds a specific permission (deny by default).
 */
export function hasPermission(
  ctx: AuthContext | null | undefined,
  permission: PermissionKey,
): boolean {
  if (!ctx) {
    return false;
  }
  return ctx.permissions.includes(permission);
}

/**
 * Enforces that a target resource belongs to the authenticated active tenant.
 */
export function assertTenantScope(ctx: AuthContext, resourceTenantId: string): void {
  if (!resourceTenantId || ctx.tenantId !== resourceTenantId) {
    throw new ForbiddenError("Recurso pertence a outro tenant.");
  }
}

/**
 * Requires an authenticated session strictly bound to the current request's resolved tenant.
 */
export async function requireAuth(): Promise<AuthContext> {
  const requestTenant = await getPublicTenantContext();
  if (!requestTenant) {
    throw new AppDomainError(
      "TENANT_CONTEXT_REQUIRED",
      "Contexto de tenant obrigatório. Acesse via /<empresa>/admin ou pelo domínio do tenant.",
      404,
    );
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  if (!token) {
    throw new UnauthorizedError();
  }

  const anySession = await getAnySessionFromToken(token);
  if (!anySession) {
    throw new UnauthorizedError();
  }

  if (anySession.scope === "PLATFORM") {
    throw new AppDomainError(
      "TENANT_SESSION_REQUIRED",
      "Sessão de plataforma não acessa diretamente o painel do cliente. Utilize o modo suporte no Backoffice.",
      403,
    );
  }

  if (anySession.activeTenantId !== requestTenant.tenantId) {
    throw new AppDomainError(
      "TENANT_MISMATCH",
      "Sua sessão pertence a outro domínio/empresa.",
      403,
    );
  }

  const ctx = await getAuthContextFromToken(token, {
    expectedTenantId: requestTenant.tenantId,
  });
  if (!ctx) {
    throw new UnauthorizedError();
  }

  return ctx;
}

/**
 * Requires both authentication and a specific RBAC permission within the active tenant.
 */
export async function requirePermission(permission: PermissionKey): Promise<AuthContext> {
  const ctx = await requireAuth();
  if (!hasPermission(ctx, permission)) {
    throw new ForbiddenError();
  }
  return ctx;
}

/**
 * Requires authentication as a platform-level Super Admin (isPlatformAdmin === true)
 * without requiring any tenant Membership.
 */
export async function requirePlatformAdmin(): Promise<PlatformAuthContext> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  if (!token) {
    throw new UnauthorizedError();
  }

  const anySession = await getAnySessionFromToken(token);
  if (!anySession) {
    throw new UnauthorizedError();
  }

  if (!anySession.isPlatformAdmin) {
    throw new ForbiddenError("Acesso restrito ao Super Admin da plataforma.");
  }

  const platformCtx = await getPlatformAuthContextFromToken(token);
  if (!platformCtx) {
    throw new ForbiddenError("Sessão de plataforma inválida. Faça login em /backoffice/login.");
  }

  return platformCtx;
}
