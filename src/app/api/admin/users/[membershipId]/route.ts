import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { updateTenantMember } from "@/modules/users/service";
import { requirePermission } from "@/server/policies/rbac";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ membershipId: string }> },
) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }
  try {
    const auth = await requirePermission("users.manage");
    const { membershipId } = await context.params;
    const body = await request.json();
    const member = await updateTenantMember(auth, membershipId, body, getClientIp(request));
    return okJson({ member }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
