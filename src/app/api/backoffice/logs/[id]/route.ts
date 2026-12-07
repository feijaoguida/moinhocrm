import { z } from "zod";
import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { deleteErrorLog, updateErrorLogResolution } from "@/modules/error-logs/service";
import { requirePlatformAdmin } from "@/server/policies/rbac";

const patchLogSchema = z.object({
  resolved: z.boolean(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }
  try {
    const auth = await requirePlatformAdmin();
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = patchLogSchema.safeParse(body);
    if (!parsed.success) {
      return errorJson("VALIDATION_ERROR", "Informe { resolved: boolean }.", 400);
    }

    const log = await updateErrorLogResolution(
      auth,
      id,
      parsed.data.resolved,
      getClientIp(request),
    );
    return okJson({ log }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error, { path: "/api/backoffice/logs/[id]", method: "PATCH" });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }
  try {
    const auth = await requirePlatformAdmin();
    const { id } = await context.params;
    const result = await deleteErrorLog(auth, id, getClientIp(request));
    return okJson(result, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error, { path: "/api/backoffice/logs/[id]", method: "DELETE" });
  }
}
