import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { createInMemoryRateLimiter, getClientIp } from "@/lib/security/rate-limit";
import { changeOwnPassword } from "@/modules/auth/password-service";
import { requireAuth } from "@/server/policies/rbac";

const changePasswordLimiter = createInMemoryRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
});

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }
  try {
    const ctx = await requireAuth();
    const ip = getClientIp(request);
    const rate = changePasswordLimiter.consume(`change-password:${ctx.userId}:${ip}`);
    if (!rate.allowed) {
      const response = errorJson(
        "RATE_LIMITED",
        "Muitas tentativas de alteração de senha. Aguarde alguns minutos.",
        429,
      );
      response.headers.set("Retry-After", String(rate.retryAfterSeconds));
      return response;
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorJson("INVALID_JSON", "Corpo inválido.", 400);
    }
    const result = await changeOwnPassword(ctx, body as never, ip);
    return okJson(result, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
