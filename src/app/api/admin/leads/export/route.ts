import { LeadStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { handleRouteError } from "@/lib/http/route-errors";
import { getClientIp } from "@/lib/security/rate-limit";
import { recordAuditLog } from "@/modules/audit/service";
import { buildLeadsCsv, listLeads } from "@/modules/leads/service";
import { requirePermission } from "@/server/policies/rbac";

export async function GET(request: Request) {
  try {
    const ctx = await requirePermission("leads.read");
    const url = new URL(request.url);
    const rawStatus = url.searchParams.get("status");
    const status =
      rawStatus && Object.values(LeadStatus).includes(rawStatus as LeadStatus)
        ? (rawStatus as LeadStatus)
        : undefined;
    const search = url.searchParams.get("search") ?? undefined;

    const leads = await listLeads(ctx.tenantId, { status, search, limit: 200 });
    const csv = buildLeadsCsv(leads);

    await recordAuditLog({
      tenantId: ctx.tenantId,
      actorUserId: ctx.userId,
      action: "leads.export",
      resource: "lead",
      ipAddress: getClientIp(request),
      metadata: { count: leads.length, status: status ?? "ALL" },
    });

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="leads-${ctx.tenantSlug}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
