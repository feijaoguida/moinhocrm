import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { getTenantSiteSettings, updateTenantSiteSettings } from "@/modules/seo/service";
import { ForbiddenError, hasPermission, requireAuth } from "@/server/policies/rbac";

export async function GET() {
  try {
    const ctx = await requireAuth();
    if (!hasPermission(ctx, "seo.manage") && !hasPermission(ctx, "settings.manage")) {
      throw new ForbiddenError();
    }
    const settings = await getTenantSiteSettings(ctx.tenantId);
    return okJson({ settings }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requireAuth();
    if (!hasPermission(ctx, "seo.manage") && !hasPermission(ctx, "settings.manage")) {
      throw new ForbiddenError();
    }
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorJson("INVALID_JSON", "Corpo da requisição inválido.", 400);
    }

    const settings = await updateTenantSiteSettings(ctx, body as never, getClientIp(request));
    return okJson({ settings }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
