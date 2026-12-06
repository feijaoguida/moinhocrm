import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { createRedirect, listRedirects } from "@/modules/seo/service";
import { requirePermission } from "@/server/policies/rbac";

export async function GET() {
  try {
    const ctx = await requirePermission("seo.manage");
    const redirects = await listRedirects(ctx.tenantId);
    return okJson({ redirects }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("seo.manage");
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorJson("INVALID_JSON", "Corpo da requisição inválido.", 400);
    }

    const redirect = await createRedirect(ctx, body as never, getClientIp(request));
    return okJson({ redirect }, 201, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
