import { LeadStatus } from "@prisma/client";
import { okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { listPlatformLeads } from "@/modules/saas/leads-service";
import { requirePlatformAdmin } from "@/server/policies/rbac";

const VALID_STATUSES = new Set<string>(Object.values(LeadStatus));

export async function GET(request: Request) {
  try {
    await requirePlatformAdmin();
    const url = new URL(request.url);
    const search = url.searchParams.get("search") ?? undefined;
    const rawStatus = url.searchParams.get("status") ?? undefined;
    const status =
      rawStatus && VALID_STATUSES.has(rawStatus) ? (rawStatus as LeadStatus) : undefined;

    const leads = await listPlatformLeads({ status, search });
    return okJson({ leads }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

