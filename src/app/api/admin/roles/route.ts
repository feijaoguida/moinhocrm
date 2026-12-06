import { NextResponse } from "next/server";
import { handleRouteError } from "@/lib/http/route-errors";
import { listTenantRoles } from "@/modules/users/service";
import { requirePermission } from "@/server/policies/rbac";

export async function GET() {
  try {
    const auth = await requirePermission("users.read");
    const roles = await listTenantRoles(auth.tenantId);
    return NextResponse.json({ roles });
  } catch (error) {
    return handleRouteError(error);
  }
}
