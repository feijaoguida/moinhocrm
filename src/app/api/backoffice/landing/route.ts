import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import {
  getBackofficeLandingConfig,
  resetSaasLandingContent,
  updateSaasLandingContent,
} from "@/modules/saas/landing-service";
import { requirePlatformAdmin } from "@/server/policies/rbac";

export async function GET() {
  try {
    await requirePlatformAdmin();
    const data = await getBackofficeLandingConfig();
    return okJson(data, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const auth = await requirePlatformAdmin();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorJson("INVALID_JSON", "Corpo inválido.", 400);
    }

    const result = await updateSaasLandingContent(auth, body, getClientIp(request));
    return okJson(result, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const auth = await requirePlatformAdmin();
    const result = await resetSaasLandingContent(auth, getClientIp(request));
    return okJson(result, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
