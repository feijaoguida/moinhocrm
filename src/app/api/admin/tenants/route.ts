import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { createTenantWithBootstrap, listAllTenants } from "@/modules/tenants/admin-service";
import { ForbiddenError, requirePermission } from "@/server/policies/rbac";

export async function GET() {
  try {
    const auth = await requirePermission("tenants.manage");
    if (!auth.isPlatformAdmin) {
      throw new ForbiddenError("Acesso restrito a administradores da plataforma.");
    }
    const tenants = await listAllTenants();
    return okJson({ tenants }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }
  try {
    const auth = await requirePermission("tenants.manage");
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorJson("INVALID_JSON", "Corpo inválido.", 400);
    }
    const tenant = await createTenantWithBootstrap(auth, body as never, getClientIp(request));
    return okJson({ tenant }, 201, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
