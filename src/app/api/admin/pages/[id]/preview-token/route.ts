import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { signPreviewToken } from "@/modules/page-builder/preview-token";
import { getPageById } from "@/modules/pages/service";
import { requirePermission } from "@/server/policies/rbac";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("pages.read");
    const { id } = await context.params;
    const page = await getPageById(ctx.tenantId, id);
    if (!page) {
      return errorJson("NOT_FOUND", "Página não encontrada.", 404);
    }

    const token = await signPreviewToken({
      userId: ctx.userId,
      tenantId: ctx.tenantId,
      pageId: page.id,
    });

    return okJson(
      {
        token,
        previewUrl: `/preview/${page.id}?token=${encodeURIComponent(token)}`,
      },
      200,
      { "Cache-Control": "no-store" },
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
