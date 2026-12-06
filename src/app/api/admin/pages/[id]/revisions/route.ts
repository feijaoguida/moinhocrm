import { okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { listPageRevisions } from "@/modules/pages/service";
import { requirePermission } from "@/server/policies/rbac";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requirePermission("pages.read");
    const { id } = await context.params;
    const data = await listPageRevisions(ctx.tenantId, id);
    return okJson(data, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
