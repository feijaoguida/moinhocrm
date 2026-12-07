import { z } from "zod";
import { errorJson, okJson } from "@/lib/http/responses";
import { setAuthCookies } from "@/lib/security/cookies";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { createInMemoryRateLimiter, getClientIp } from "@/lib/security/rate-limit";
import { loginWithPassword } from "@/modules/auth/service";
import { resolveTenantFromHeaders } from "@/modules/tenants/resolve-tenant";

const loginBodySchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(256),
});

const loginRateLimiter = createInMemoryRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
});

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorJson("INVALID_JSON", "Corpo da requisição inválido.", 400);
  }

  const parsed = loginBodySchema.safeParse(body);
  if (!parsed.success) {
    return errorJson("VALIDATION_ERROR", "Informe um e-mail válido e uma senha.", 400);
  }

  const requestTenant = await resolveTenantFromHeaders(request.headers);
  if (!requestTenant) {
    return errorJson(
      "TENANT_CONTEXT_REQUIRED",
      "Acesse o login pelo endereço da sua empresa (/<empresa>/admin/login ou domínio próprio).",
      404,
    );
  }

  const ipAddress = getClientIp(request);
  const rateKey = `${ipAddress}:${requestTenant.tenantId}:${parsed.data.email.toLowerCase()}`;
  const rate = loginRateLimiter.consume(rateKey);
  if (!rate.allowed) {
    const response = errorJson(
      "RATE_LIMITED",
      "Muitas tentativas de login. Aguarde alguns minutos.",
      429,
    );
    response.headers.set("Retry-After", String(rate.retryAfterSeconds));
    return response;
  }

  const result = await loginWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
    requiredTenantId: requestTenant.tenantId,
    ipAddress,
    userAgent: request.headers.get("user-agent"),
  });

  if (!result.ok) {
    return errorJson("INVALID_CREDENTIALS", result.message, 401);
  }

  loginRateLimiter.reset(rateKey);

  const response = okJson(
    {
      user: {
        id: result.context.userId,
        email: result.context.email,
        name: result.context.name,
      },
      tenant: {
        id: result.context.tenantId,
        slug: result.context.tenantSlug,
        name: result.context.tenantName,
      },
      role: {
        key: result.context.roleKey,
        name: result.context.roleName,
      },
    },
    200,
    { "Cache-Control": "no-store" },
  );

  setAuthCookies(response, {
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
  });

  return response;
}
