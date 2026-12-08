import { cookies } from "next/headers";
import { errorJson, okJson } from "@/lib/http/responses";
import { clearAuthCookies, REFRESH_COOKIE_NAME, setAuthCookies } from "@/lib/security/cookies";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { createInMemoryRateLimiter, getClientIp } from "@/lib/security/rate-limit";
import { refreshSession } from "@/modules/auth/service";
import { resolveTenantFromHeaders } from "@/modules/tenants/resolve-tenant";

const refreshLimiter = createInMemoryRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 30,
});

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  const ipAddress = getClientIp(request);
  const rate = refreshLimiter.consume(`refresh:${ipAddress}`);
  if (!rate.allowed) {
    const response = errorJson(
      "RATE_LIMITED",
      "Muitas solicitações de atualização de sessão. Aguarde alguns instantes.",
      429,
    );
    response.headers.set("Retry-After", String(rate.retryAfterSeconds));
    return response;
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
    ipAddress,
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
