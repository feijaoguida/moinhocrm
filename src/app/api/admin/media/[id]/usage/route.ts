import { NextResponse } from "next/server";
import { handleRouteError } from "@/lib/http/route-errors";
import { getMediaAssetUsage } from "@/modules/media/service";
import { requirePermission } from "@/server/policies/rbac";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requirePermission("media.read");
    const { id } = await context.params;
    const usage = await getMediaAssetUsage(auth.tenantId, id);
    return NextResponse.json({ usage });
  } catch (error) {
    return handleRouteError(error);
  }
}
