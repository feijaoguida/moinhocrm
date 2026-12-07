import { ErrorLogLevel } from "@prisma/client";
import { okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { listErrorLogs } from "@/modules/error-logs/service";
import { requirePlatformAdmin } from "@/server/policies/rbac";

export async function GET(request: Request) {
  try {
    await requirePlatformAdmin();
    const { searchParams } = new URL(request.url);
    const levelRaw = searchParams.get("level");
    const statusRaw = searchParams.get("status");
    const pageRaw = Number(searchParams.get("page") ?? "1");

    const data = await listErrorLogs({
      level:
        levelRaw && (Object.values(ErrorLogLevel) as string[]).includes(levelRaw)
          ? (levelRaw as ErrorLogLevel)
          : undefined,
      source: searchParams.get("source") || undefined,
      tenantId: searchParams.get("tenantId") || undefined,
      status:
        statusRaw === "all" || statusRaw === "open" || statusRaw === "resolved"
          ? statusRaw
          : "open",
      search: searchParams.get("search") || undefined,
      page: Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1,
      pageSize: 25,
    });

    return okJson(data, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error, { path: "/api/backoffice/logs", method: "GET" });
  }
}
