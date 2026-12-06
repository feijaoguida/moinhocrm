import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { deletePage, getPageById, updatePage } from "@/modules/pages/service";
import { requirePermission } from "@/server/policies/rbac";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePermission("pages.read");
    const { id } = await context.params;
    const page = await getPageById(ctx.tenantId, id);
    if (!page) {
      return errorJson("NOT_FOUND", "Página não encontrada.", 404);
    }
    return okJson({ page }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("pages.update");
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorJson("INVALID_JSON", "Corpo da requisição inválido.", 400);
    }

    const page = await updatePage(ctx, id, body as never, getClientIp(request));
    return okJson({ page }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("pages.delete");
    const { id } = await context.params;
    const result = await deletePage(ctx, id, getClientIp(request));
    return okJson(result, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
