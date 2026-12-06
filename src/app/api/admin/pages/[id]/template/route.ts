import { z } from "zod";
import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { applyPageTemplate } from "@/modules/page-builder/service";
import { requirePermission } from "@/server/policies/rbac";

const applyTemplateSchema = z.object({
  templateKey: z.string().trim().min(1).max(64),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("pages.update");
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = applyTemplateSchema.safeParse(body);
    if (!parsed.success) {
      return errorJson("VALIDATION_ERROR", "Informe um templateKey válido.", 400);
    }

    const sections = await applyPageTemplate(
      ctx,
      id,
      parsed.data.templateKey,
      getClientIp(request),
    );
    return okJson({ sections }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
