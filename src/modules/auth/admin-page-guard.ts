import { redirect } from "next/navigation";
import { withAdminPath } from "@/lib/admin/paths";
import type { PermissionKey } from "@/modules/auth/permissions";
import { getCurrentAuthContext } from "@/modules/auth/service";
import type { AuthContext } from "@/modules/auth/types";
import {
  getPublicTenantContext,
  type ResolvedTenantContext,
} from "@/modules/tenants/resolve-tenant";
import { hasPermission } from "@/server/policies/rbac";

export type AdminPageGuardResult =
  | { status: "no_tenant" }
  | { status: "forbidden"; auth: AuthContext; tenant: ResolvedTenantContext }
  | { status: "ok"; auth: AuthContext; tenant: ResolvedTenantContext };

/**
 * Resolves and strictly enforces tenant-scoped authentication for all `/admin/**` pages.
 * - Blocks root `/admin` without a resolved tenant (`status: "no_tenant"`).
 * - Redirects to `<basePath>/admin/login` when unauthenticated or when cookie belongs to a different tenant.
 * - Optionally validates an RBAC permission.
 */
export async function requireAdminPageContext(
  requiredAnyPermissions?: PermissionKey | PermissionKey[],
): Promise<AdminPageGuardResult> {
  const tenant = await getPublicTenantContext();
  if (!tenant) {
    return { status: "no_tenant" };
  }

  const auth = await getCurrentAuthContext({ expectedTenantId: tenant.tenantId });
  if (!auth) {
    redirect(withAdminPath(tenant.basePath, "/login"));
  }

  if (requiredAnyPermissions) {
    const perms = Array.isArray(requiredAnyPermissions)
      ? requiredAnyPermissions
      : [requiredAnyPermissions];
    const allowed = perms.some((perm) => hasPermission(auth, perm));
    if (!allowed) {
      return { status: "forbidden", auth, tenant };
    }
  }

  return { status: "ok", auth, tenant };
}
