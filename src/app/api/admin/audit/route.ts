import { NextResponse } from "next/server";
import { handleRouteError } from "@/lib/http/route-errors";
import { listAuditLogs } from "@/modules/audit/service";
import { requirePermission } from "@/server/policies/rbac";

export async function GET(request: Request) {
  try {
    const auth = await requirePermission("audit.read");
    const { searchParams } = new URL(request.url);
    const limitParam = searchParams.get("limit");
    const parsedLimit = limitParam ? Number(limitParam) : 60;
    const limit = Number.isFinite(parsedLimit) ? parsedLimit : 60;
    const cursor = searchParams.get("cursor") ?? undefined;

    const logs = await listAuditLogs(auth.tenantId, {
      action: searchParams.get("action") ?? undefined,
      resource: searchParams.get("resource") ?? undefined,
      actorUserId: searchParams.get("actorUserId") ?? undefined,
      from: searchParams.get("from") ?? undefined,
      to: searchParams.get("to") ?? undefined,
      limit,
      cursor,
    });
    const nextCursor = logs.length === limit ? (logs[logs.length - 1]?.id ?? null) : null;

    return NextResponse.json({ logs, nextCursor });
  } catch (error) {
    return handleRouteError(error);
  }
}
