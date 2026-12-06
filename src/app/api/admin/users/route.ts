import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { createTenantUser, listTenantMembers } from "@/modules/users/service";
import { requirePermission } from "@/server/policies/rbac";

export async function GET() {
  try {
    const auth = await requirePermission("users.read");
    const members = await listTenantMembers(auth.tenantId);
    return okJson({ members }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }
  try {
    const auth = await requirePermission("users.manage");
    const body = await request.json();
    const member = await createTenantUser(auth, body, getClientIp(request));
    return okJson({ member }, 201, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
