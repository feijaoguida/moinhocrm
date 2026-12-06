import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { listMenus, upsertMenuWithItems } from "@/modules/menus/service";
import { requirePermission } from "@/server/policies/rbac";

export async function GET() {
  try {
    const ctx = await requirePermission("pages.read");
    const menus = await listMenus(ctx.tenantId);
    return okJson({ menus }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PUT(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("settings.manage");
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorJson("INVALID_JSON", "Corpo da requisição inválido.", 400);
    }

    const menu = await upsertMenuWithItems(ctx, body as never, getClientIp(request));
    return okJson({ menu }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
