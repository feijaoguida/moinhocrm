import { MediaVisibility } from "@prisma/client";
import { z } from "zod";
import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { deleteMediaAsset, updateMediaAltText } from "@/modules/media/service";
import { requirePermission } from "@/server/policies/rbac";

const patchMediaSchema = z.object({
  altText: z.string().trim().max(300).nullable().optional(),
  visibility: z.nativeEnum(MediaVisibility).optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("media.manage");
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = patchMediaSchema.safeParse(body);
    if (!parsed.success) {
      return errorJson("VALIDATION_ERROR", "Dados inválidos para mídia.", 400);
    }

    const asset = await updateMediaAltText(
      ctx,
      id,
      parsed.data.altText,
      getClientIp(request),
      parsed.data.visibility,
    );
    return okJson({ asset }, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const ctx = await requirePermission("media.manage");
    const { id } = await context.params;
    const result = await deleteMediaAsset(ctx, id, getClientIp(request));
    return okJson(result, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error);
  }
}
