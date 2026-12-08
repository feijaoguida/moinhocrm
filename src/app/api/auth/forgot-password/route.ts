import { getServerEnv, resolveEffectiveAppUrl } from "@/lib/env";
import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { createInMemoryRateLimiter, getClientIp } from "@/lib/security/rate-limit";
import { requestPasswordReset } from "@/modules/auth/password-service";
import { resolveTenantFromHeaders } from "@/modules/tenants/resolve-tenant";

const forgotPasswordLimiter = createInMemoryRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
});

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  const ip = getClientIp(request);
  const rl = forgotPasswordLimiter.consume(`forgot-password:${ip}`);
  if (!rl.allowed) {
    const response = errorJson(
      "RATE_LIMITED",
      "Muitas solicitações. Tente novamente mais tarde.",
      429,
    );
    response.headers.set("Retry-After", String(rl.retryAfterSeconds));
    return response;
  }

  try {
    const body = (await request.json().catch(() => null)) as { email?: string } | null;
    if (!body?.email) {
      return errorJson("VALIDATION_ERROR", "Informe seu e-mail.", 400);
    }
    const tenant = await resolveTenantFromHeaders(request.headers);
    const safeBaseOrigin = resolveEffectiveAppUrl(getServerEnv()).replace(/\/$/, "");
    const resetBase = tenant?.basePath ? `${safeBaseOrigin}${tenant.basePath}` : safeBaseOrigin;
    await requestPasswordReset(body.email, resetBase, ip);
    return okJson(
      {
        message:
          "Se o e-mail estiver cadastrado, enviaremos as instruções para redefinição de senha.",
      },
      200,
      { "Cache-Control": "no-store" },
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
