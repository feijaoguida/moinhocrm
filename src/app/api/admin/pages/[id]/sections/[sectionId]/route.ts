import { z } from "zod";
import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { deletePageSection, updatePageSection } from "@/modules/page-builder/service";
import { requirePermission } from "@/server/policies/rbac";

const updateSectionBodySchema = z.object({
  variant: z.string().trim().optional(),
  data: z.unknown().optional(),
  isVisible: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; sectionId: string }> },
) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("pages.update");
    const { id, sectionId } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = updateSectionBodySchema.safeParse(body);
    if (!parsed.success) {
      return errorJson("VALIDATION_ERROR", "Payload de seção inválido.", 400);
    }

    const section = await updatePageSection(ctx, id, sectionId, parsed.data, getClientIp(request));
    return okJson({ section }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string; sectionId: string }> },
) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("pages.update");
    const { id, sectionId } = await context.params;
    const result = await deletePageSection(ctx, id, sectionId, getClientIp(request));
    return okJson(result, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
