import { okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { getBackofficeOverview } from "@/modules/backoffice/service";
import { requirePlatformAdmin } from "@/server/policies/rbac";

export async function GET() {
  try {
    await requirePlatformAdmin();
    const overview = await getBackofficeOverview();
    return okJson(overview, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
