import { z } from "zod";
import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { addPageSection, listPageSections } from "@/modules/page-builder/service";
import { requirePermission } from "@/server/policies/rbac";

const addSectionBodySchema = z.object({
  type: z.string().trim().min(1),
  variant: z.string().trim().optional(),
  data: z.unknown().optional(),
  isVisible: z.boolean().optional(),
});

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePermission("pages.read");
    const { id } = await context.params;
    const sections = await listPageSections(ctx.tenantId, id);
    return okJson({ sections }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("pages.update");
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = addSectionBodySchema.safeParse(body);
    if (!parsed.success) {
      return errorJson("VALIDATION_ERROR", "Payload de seção inválido.", 400);
    }

    const section = await addPageSection(ctx, id, parsed.data, getClientIp(request));
    return okJson({ section }, 201, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
