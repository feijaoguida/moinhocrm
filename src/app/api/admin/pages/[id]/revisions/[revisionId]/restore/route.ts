import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { restorePageRevision } from "@/modules/pages/service";
import { requirePermission } from "@/server/policies/rbac";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; revisionId: string }> },
) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("pages.update");
    const { id, revisionId } = await context.params;
    const result = await restorePageRevision(ctx, id, revisionId, getClientIp(request));
    return okJson(result, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
