import { errorJson, okJson } from "@/lib/http/responses";
import { getCurrentAuthContext } from "@/modules/auth/service";

export async function GET() {
  const context = await getCurrentAuthContext();
  if (!context) {
    return errorJson("UNAUTHORIZED", "Autenticação obrigatória.", 401);
  }

  return okJson(
    {
      user: {
        id: context.userId,
        email: context.email,
        name: context.name,
        isPlatformAdmin: context.isPlatformAdmin,
      },
      tenant: {
        id: context.tenantId,
        slug: context.tenantSlug,
        name: context.tenantName,
      },
      role: {
        key: context.roleKey,
        name: context.roleName,
      },
      permissions: context.permissions,
    },
    200,
    { "Cache-Control": "no-store" },
  );
}
