import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { duplicatePageSection } from "@/modules/page-builder/service";
import { requirePermission } from "@/server/policies/rbac";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; sectionId: string }> },
) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("pages.update");
    const { id, sectionId } = await context.params;
    const section = await duplicatePageSection(ctx, id, sectionId, getClientIp(request));
    return okJson({ section }, 201, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
