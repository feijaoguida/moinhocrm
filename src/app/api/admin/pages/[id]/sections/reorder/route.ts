import { z } from "zod";
import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { reorderPageSections } from "@/modules/page-builder/service";
import { requirePermission } from "@/server/policies/rbac";

const reorderSchema = z.object({
  orderedSectionIds: z.array(z.string().min(1)).max(100),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("pages.update");
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = reorderSchema.safeParse(body);
    if (!parsed.success) {
      return errorJson("VALIDATION_ERROR", "Lista de ordenação inválida.", 400);
    }

    const sections = await reorderPageSections(
      ctx,
      id,
      parsed.data.orderedSectionIds,
      getClientIp(request),
    );
    return okJson({ sections }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
