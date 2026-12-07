import { ForbiddenError, UnauthorizedError } from "@/lib/http/errors";
import type { PermissionKey } from "@/modules/auth/permissions";
import { getCurrentAuthContext } from "@/modules/auth/service";
import type { AuthContext } from "@/modules/auth/types";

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
 * Requires an authenticated session with an active tenant membership.
 */
export async function requireAuth(): Promise<AuthContext> {
  const ctx = await getCurrentAuthContext();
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
 * Requires authentication as a platform-level Super Admin (isPlatformAdmin === true).
 */
export async function requirePlatformAdmin(): Promise<AuthContext> {
  const ctx = await requireAuth();
  if (!ctx.isPlatformAdmin) {
    throw new ForbiddenError("Acesso restrito ao Super Admin da plataforma.");
  }
  return ctx;
}
