import type { PermissionKey } from "@/modules/auth/permissions";

export interface AuthContext {
  userId: string;
  email: string;
  name: string;
  isPlatformAdmin: boolean;
  sessionId: string;
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  roleKey: string;
  roleName: string;
  permissions: readonly PermissionKey[];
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

export interface RefreshResult {
  accessToken: string;
  refreshToken: string;
  context: AuthContext;
}
