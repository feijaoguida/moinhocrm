import type { PermissionKey } from "@/modules/auth/permissions";

export interface AuthContext {
  userId: string;
  email: string;
  name: string;
  isPlatformAdmin: boolean;
  sessionId: string;
  scope?: "TENANT" | "PLATFORM_IMPERSONATION";
  isImpersonating?: boolean;
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  roleKey: string;
  roleName: string;
  permissions: readonly PermissionKey[];
}

export interface PlatformAuthContext {
  userId: string;
  email: string;
  name: string;
  isPlatformAdmin: true;
  sessionId: string;
  scope: "PLATFORM" | "PLATFORM_IMPERSONATION";
  impersonatedTenantId: string | null;
}

export type LoginResult =
  | {
      ok: true;
      accessToken: string;
      refreshToken: string;
      context: AuthContext;
    }
  | {
      ok: false;
      message: string;
    };

export type PlatformLoginResult =
  | {
      ok: true;
      accessToken: string;
      refreshToken: string;
      context: PlatformAuthContext;
    }
  | {
      ok: false;
      message: string;
    };

export interface RefreshResult {
  accessToken: string;
  refreshToken: string;
  context: AuthContext;
}
