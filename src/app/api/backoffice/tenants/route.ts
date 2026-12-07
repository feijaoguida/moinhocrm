import { TenantStatus } from "@prisma/client";
import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { listBackofficeTenants, provisionTenantFromBackoffice } from "@/modules/backoffice/service";
import { requirePlatformAdmin } from "@/server/policies/rbac";

export async function GET(request: Request) {
  try {
    await requirePlatformAdmin();
    const url = new URL(request.url);
    const search = url.searchParams.get("search") ?? undefined;
    const rawStatus = url.searchParams.get("status");
    const status =
      rawStatus === TenantStatus.ACTIVE || rawStatus === TenantStatus.SUSPENDED
        ? rawStatus
        : undefined;

    const tenants = await listBackofficeTenants({ search, status });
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
    const auth = await requirePlatformAdmin();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorJson("INVALID_JSON", "Corpo inválido.", 400);
    }

    const result = await provisionTenantFromBackoffice(auth, body as never, getClientIp(request));
    return okJson(result, 201, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
