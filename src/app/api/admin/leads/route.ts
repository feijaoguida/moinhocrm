import { LeadStatus } from "@prisma/client";
import { okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { listLeads } from "@/modules/leads/service";
import { requirePermission } from "@/server/policies/rbac";

export async function GET(request: Request) {
  try {
    const ctx = await requirePermission("leads.read");
    const url = new URL(request.url);
    const statusParam = url.searchParams.get("status");
    const status =
      statusParam && Object.values(LeadStatus).includes(statusParam as LeadStatus)
        ? (statusParam as LeadStatus)
        : undefined;

    const limitParam = Number(url.searchParams.get("limit") ?? "50");
    const limit = Number.isFinite(limitParam) ? limitParam : 50;
    const cursor = url.searchParams.get("cursor") ?? undefined;

    const leads = await listLeads(ctx.tenantId, { status, limit, cursor });
    const nextCursor = leads.length === limit ? (leads[leads.length - 1]?.id ?? null) : null;
    return okJson({ leads, nextCursor }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
