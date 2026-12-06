import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { createArticleCategory, listArticleCategories } from "@/modules/content/service";
import { requirePermission } from "@/server/policies/rbac";

export async function GET() {
  try {
    const ctx = await requirePermission("articles.manage");
    const categories = await listArticleCategories(ctx.tenantId);
    return okJson({ categories }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("articles.manage");
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorJson("INVALID_JSON", "Corpo da requisição inválido.", 400);
    }

    const category = await createArticleCategory(ctx, body as never, getClientIp(request));
    return okJson({ category }, 201, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
