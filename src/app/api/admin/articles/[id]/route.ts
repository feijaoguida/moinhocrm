import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { deleteArticle, getArticleById, updateArticle } from "@/modules/content/service";
import { requirePermission } from "@/server/policies/rbac";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePermission("articles.manage");
    const { id } = await context.params;
    const article = await getArticleById(ctx.tenantId, id);
    if (!article) {
      return errorJson("NOT_FOUND", "Artigo não encontrado.", 404);
    }
    return okJson({ article }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("articles.manage");
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorJson("INVALID_JSON", "Corpo da requisição inválido.", 400);
    }

    const article = await updateArticle(ctx, id, body as never, getClientIp(request));
    return okJson({ article }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("articles.manage");
    const { id } = await context.params;
    const result = await deleteArticle(ctx, id, getClientIp(request));
    return okJson(result, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
