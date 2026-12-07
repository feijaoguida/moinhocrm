import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { createScopedBackofficeContext } from "@/modules/backoffice/service";
import { deleteTenantDomain } from "@/modules/domains/service";
import { requirePlatformAdmin } from "@/server/policies/rbac";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string; domainId: string }> },
) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }
  try {
    const auth = await requirePlatformAdmin();
    const { id, domainId } = await context.params;
    const tenant = await prisma.tenant.findUnique({
      where: { id },
      select: { id: true, slug: true, name: true },
    });
    if (!tenant) {
      return errorJson("NOT_FOUND", "Tenant não encontrado.", 404);
    }

    const scopedCtx = createScopedBackofficeContext(auth, tenant);
    const result = await deleteTenantDomain(scopedCtx, domainId, getClientIp(request));
    return okJson(result, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
