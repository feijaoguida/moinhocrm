import { MediaVisibility } from "@prisma/client";
import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { listMediaAssets, uploadMediaAsset } from "@/modules/media/service";
import { requirePermission } from "@/server/policies/rbac";

export async function GET(request: Request) {
  try {
    const ctx = await requirePermission("media.read");
    const url = new URL(request.url);
    const limitParam = Number(url.searchParams.get("limit") ?? "50");
    const search = url.searchParams.get("search") ?? undefined;
    const rawType = url.searchParams.get("type");
    const type = rawType === "image" || rawType === "pdf" ? rawType : "all";
    const rawVisibility = url.searchParams.get("visibility");
    const visibility =
      rawVisibility === MediaVisibility.PUBLIC || rawVisibility === MediaVisibility.PRIVATE
        ? rawVisibility
        : undefined;
    const cursor = url.searchParams.get("cursor") ?? undefined;
    const assets = await listMediaAssets(ctx.tenantId, {
      limit: Number.isFinite(limitParam) ? limitParam : 50,
      search,
      type,
      visibility,
      cursor,
    });
    const nextCursor =
      assets.length === (Number.isFinite(limitParam) ? limitParam : 50)
        ? (assets[assets.length - 1]?.id ?? null)
        : null;
    return okJson({ assets, nextCursor }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("media.manage");
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return errorJson("FILE_REQUIRED", "Envie um arquivo válido.", 400);
    }

    const rawAltText = formData.get("altText");
    const rawVisibility = formData.get("visibility");
    const visibility =
      rawVisibility === MediaVisibility.PRIVATE ? MediaVisibility.PRIVATE : MediaVisibility.PUBLIC;

    const buffer = Buffer.from(await file.arrayBuffer());
    const asset = await uploadMediaAsset(
      ctx,
      {
        filename: file.name,
        buffer,
        altText: typeof rawAltText === "string" ? rawAltText : null,
        visibility,
      },
      getClientIp(request),
    );

    return okJson({ asset }, 201, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
