import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { deletePlatformPlan, updatePlatformPlan } from "@/modules/plans/service";
import { requirePlatformAdmin } from "@/server/policies/rbac";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const [ctx, { id }, body] = await Promise.all([
      requirePlatformAdmin(),
      context.params,
      request.json().catch(() => null),
    ]);
    if (!body || typeof body !== "object") {
      return errorJson("INVALID_JSON", "Corpo da requisição inválido.", 400);
    }

    const plan = await updatePlatformPlan(ctx, id, body as never, getClientIp(request));
    return okJson({ plan }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const [ctx, { id }] = await Promise.all([requirePlatformAdmin(), context.params]);
    const result = await deletePlatformPlan(ctx, id, getClientIp(request));
    return okJson(result, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
