import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { createInMemoryRateLimiter, getClientIp } from "@/lib/security/rate-limit";
import { generateEditorialDraft, listAIGenerations } from "@/modules/ai/service";
import { requirePermission } from "@/server/policies/rbac";

const aiRateLimiter = createInMemoryRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 20,
});

export async function GET() {
  try {
    const ctx = await requirePermission("ai.use");
    const generations = await listAIGenerations(ctx.tenantId);
    return okJson({ generations }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("ai.use");
    const rate = aiRateLimiter.consume(`${ctx.tenantId}:${ctx.userId}`);
    if (!rate.allowed) {
      const response = errorJson(
        "RATE_LIMITED",
        "Limite de requisições ao copiloto de IA atingido. Aguarde alguns minutos.",
        429,
      );
      response.headers.set("Retry-After", String(rate.retryAfterSeconds));
      return response;
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorJson("INVALID_JSON", "Corpo da requisição inválido.", 400);
    }

    const generation = await generateEditorialDraft(ctx, body as never, getClientIp(request));
    return okJson({ generation }, 201, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
