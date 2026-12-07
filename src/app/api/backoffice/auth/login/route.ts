import { z } from "zod";
import { errorJson, okJson } from "@/lib/http/responses";
import { setAuthCookies } from "@/lib/security/cookies";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { createInMemoryRateLimiter, getClientIp } from "@/lib/security/rate-limit";
import { loginPlatformAdmin } from "@/modules/auth/service";

const loginBodySchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(256),
});

const backofficeLoginLimiter = createInMemoryRateLimiter({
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

  const ipAddress = getClientIp(request);
  const rateKey = `backoffice:${ipAddress}:${parsed.data.email.toLowerCase()}`;
  const rate = backofficeLoginLimiter.consume(rateKey);
  if (!rate.allowed) {
    const response = errorJson(
      "RATE_LIMITED",
      "Muitas tentativas de login. Aguarde alguns minutos.",
      429,
    );
    response.headers.set("Retry-After", String(rate.retryAfterSeconds));
    return response;
  }

  const result = await loginPlatformAdmin({
    email: parsed.data.email,
    password: parsed.data.password,
    ipAddress,
    userAgent: request.headers.get("user-agent"),
  });

  if (!result.ok) {
    return errorJson("INVALID_CREDENTIALS", result.message, 401);
  }

  backofficeLoginLimiter.reset(rateKey);

  const response = okJson(
    {
      user: {
        id: result.context.userId,
        email: result.context.email,
        name: result.context.name,
        isPlatformAdmin: true,
      },
      scope: result.context.scope,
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
