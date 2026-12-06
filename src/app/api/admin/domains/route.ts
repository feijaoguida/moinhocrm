import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { createTenantDomain, listTenantDomains } from "@/modules/domains/service";
import { requirePermission } from "@/server/policies/rbac";

export async function GET() {
  try {
    const auth = await requirePermission("domains.manage");
    const domains = await listTenantDomains(auth.tenantId);
    return okJson({ domains }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }
  try {
    const auth = await requirePermission("domains.manage");
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorJson("INVALID_JSON", "Corpo inválido.", 400);
    }
    const domain = await createTenantDomain(auth, body as never, getClientIp(request));
    return okJson({ domain }, 201, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
