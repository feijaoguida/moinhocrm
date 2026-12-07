import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import {
  deleteBackofficeTenantUser,
  updateBackofficeTenantUser,
} from "@/modules/backoffice/service";
import { requirePlatformAdmin } from "@/server/policies/rbac";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; membershipId: string }> },
) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }
  try {
    const auth = await requirePlatformAdmin();
    const { id, membershipId } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorJson("INVALID_JSON", "Corpo inválido.", 400);
    }
    const membership = await updateBackofficeTenantUser(
      auth,
      id,
      membershipId,
      body as never,
      getClientIp(request),
    );
    return okJson({ membership }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string; membershipId: string }> },
) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }
  try {
    const auth = await requirePlatformAdmin();
    const { id, membershipId } = await context.params;
    const result = await deleteBackofficeTenantUser(auth, id, membershipId, getClientIp(request));
    return okJson(result, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
