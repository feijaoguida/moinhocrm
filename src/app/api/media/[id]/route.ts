import { MediaVisibility } from "@prisma/client";
import { NextResponse } from "next/server";
import { errorJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { getStorageAdapter } from "@/lib/storage";
import { getCurrentAuthContext } from "@/modules/auth/service";
import { resolveTenantFromHeaders } from "@/modules/tenants/resolve-tenant";
import { hasPermission } from "@/server/policies/rbac";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;

    const asset = await prisma.mediaAsset.findUnique({
      where: { id },
      select: {
        id: true,
        tenantId: true,
        storageKey: true,
        mimeType: true,
        visibility: true,
      },
    });

    if (!asset) {
      return errorJson("NOT_FOUND", "Arquivo não encontrado.", 404);
    }

    if (asset.visibility === MediaVisibility.PRIVATE) {
      const auth = await getCurrentAuthContext();
      if (!auth || auth.tenantId !== asset.tenantId || !hasPermission(auth, "media.read")) {
        return errorJson("FORBIDDEN", "Acesso negado.", 403);
      }
    } else {
      // Public media must belong to the resolved public tenant or an authenticated session of that tenant
      const publicTenant = await resolveTenantFromHeaders(request.headers);
      if (!publicTenant || publicTenant.tenantId !== asset.tenantId) {
        const auth = await getCurrentAuthContext();
        if (!auth || auth.tenantId !== asset.tenantId) {
          return errorJson("NOT_FOUND", "Arquivo não encontrado.", 404);
        }
      }
    }

    const buffer = await getStorageAdapter().get(asset.storageKey);
    if (!buffer) {
      return errorJson("NOT_FOUND", "Arquivo não encontrado.", 404);
    }

    const headers: Record<string, string> = {
      "Content-Type": asset.mimeType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control":
        asset.visibility === MediaVisibility.PRIVATE
          ? "private, no-store"
          : "public, max-age=31536000, immutable",
    };

    if (asset.mimeType === "application/pdf") {
      headers["Content-Disposition"] = "inline";
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers,
    });
  } catch (error) {
    return handleRouteError(error, {
      source: "media",
      path: "/api/media/[id]",
      method: "GET",
    });
  }
}
