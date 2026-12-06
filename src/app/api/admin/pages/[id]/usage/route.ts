import { NextResponse } from "next/server";
import { handleRouteError } from "@/lib/http/route-errors";
import { getPageUsage } from "@/modules/pages/service";
import { requirePermission } from "@/server/policies/rbac";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requirePermission("pages.read");
    const { id } = await context.params;
    const usage = await getPageUsage(auth.tenantId, id);
    return NextResponse.json({ usage });
  } catch (error) {
    return handleRouteError(error);
  }
}
