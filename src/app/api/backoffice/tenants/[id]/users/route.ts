import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import {
  createBackofficeTenantUser,
  listBackofficeTenantUsers,
} from "@/modules/backoffice/service";
import { requirePlatformAdmin } from "@/server/policies/rbac";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requirePlatformAdmin();
    const { id } = await context.params;
    const data = await listBackofficeTenantUsers(auth, id);
    return okJson(data, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }
  try {
    const auth = await requirePlatformAdmin();
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorJson("INVALID_JSON", "Corpo inválido.", 400);
    }
    const membership = await createBackofficeTenantUser(
      auth,
      id,
      body as never,
      getClientIp(request),
    );
    return okJson({ membership }, 201, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
