import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { createScopedBackofficeContext } from "@/modules/backoffice/service";
import { createTenantDomain } from "@/modules/domains/service";
import { requirePlatformAdmin } from "@/server/policies/rbac";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }
  try {
    const auth = await requirePlatformAdmin();
    const { id } = await context.params;
    const tenant = await prisma.tenant.findUnique({
      where: { id },
      select: { id: true, slug: true, name: true },
    });
    if (!tenant) {
      return errorJson("NOT_FOUND", "Tenant não encontrado.", 404);
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return errorJson("INVALID_JSON", "Corpo inválido.", 400);
    }

    const scopedCtx = createScopedBackofficeContext(auth, tenant);
    const domain = await createTenantDomain(scopedCtx, body as never, getClientIp(request));
    return okJson({ domain }, 201, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
