import { cookies } from "next/headers";
import { errorJson, okJson } from "@/lib/http/responses";
import { clearAuthCookies, REFRESH_COOKIE_NAME, setAuthCookies } from "@/lib/security/cookies";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { refreshSession } from "@/modules/auth/service";
import { resolveTenantFromHeaders } from "@/modules/tenants/resolve-tenant";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  const requestTenant = await resolveTenantFromHeaders(request.headers);
  if (!requestTenant) {
    return errorJson("TENANT_CONTEXT_REQUIRED", "Contexto de tenant obrigatório.", 404);
  }

  const cookieStore = await cookies();
  const rawRefresh = cookieStore.get(REFRESH_COOKIE_NAME)?.value;

  if (!rawRefresh) {
    return errorJson("UNAUTHORIZED", "Sessão inválida ou expirada.", 401);
  }

  const rotated = await refreshSession({
    refreshToken: rawRefresh,
    expectedTenantId: requestTenant.tenantId,
    ipAddress: getClientIp(request),
  });

  if (!rotated) {
    const response = errorJson("UNAUTHORIZED", "Sessão inválida ou expirada.", 401);
    clearAuthCookies(response);
    return response;
  }

  const response = okJson(
    {
      user: {
        id: rotated.context.userId,
        email: rotated.context.email,
        name: rotated.context.name,
      },
      tenant: {
        id: rotated.context.tenantId,
        slug: rotated.context.tenantSlug,
        name: rotated.context.tenantName,
      },
      role: {
        key: rotated.context.roleKey,
        name: rotated.context.roleName,
      },
    },
    200,
    { "Cache-Control": "no-store" },
  );

  setAuthCookies(response, {
    accessToken: rotated.accessToken,
    refreshToken: rotated.refreshToken,
  });

  return response;
}
