import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { createInMemoryRateLimiter, getClientIp } from "@/lib/security/rate-limit";
import { submitPlatformLead } from "@/modules/saas/leads-service";

const saasLeadLimiter = createInMemoryRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
});

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  const ipAddress = getClientIp(request);
  const rate = saasLeadLimiter.consume(ipAddress);
  if (!rate.allowed) {
    const response = errorJson(
      "RATE_LIMITED",
      "Muitas solicitações enviadas. Tente novamente em alguns minutos.",
      429,
    );
    response.headers.set("Retry-After", String(rate.retryAfterSeconds));
    return response;
  }

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorJson("INVALID_JSON", "Corpo da requisição inválido.", 400);
    }

    // Honeypot anti-spam trap: silently accept without persisting
    const honeypot = (body as Record<string, unknown>).website;
    if (typeof honeypot === "string" && honeypot.trim().length > 0) {
      return okJson({ accepted: true }, 201, { "Cache-Control": "no-store" });
    }

    const lead = await submitPlatformLead(body as never, ipAddress);
    return okJson({ lead }, 201, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

