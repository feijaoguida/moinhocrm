import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { recycleErrorLogs, recycleErrorLogsSchema } from "@/modules/error-logs/service";
import { requirePlatformAdmin } from "@/server/policies/rbac";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }
  try {
    const auth = await requirePlatformAdmin();
    const body = await request.json().catch(() => null);
    const parsed = recycleErrorLogsSchema.safeParse(body);
    if (!parsed.success) {
      return errorJson(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Parâmetros de reciclagem inválidos.",
        400,
      );
    }

    const result = await recycleErrorLogs({
      mode: parsed.data.mode,
      olderThanDays: parsed.data.olderThanDays,
      maxRows: parsed.data.maxRows,
      actorUserId: auth.userId,
      ipAddress: getClientIp(request),
    });

    return okJson(result, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error, { path: "/api/backoffice/logs/recycle", method: "POST" });
  }
}
