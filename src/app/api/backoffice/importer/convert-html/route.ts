import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { convertHtmlZipToManifestDraft } from "@/modules/importer/html-converter";
import { requirePlatformAdmin } from "@/server/policies/rbac";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    await requirePlatformAdmin();
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return errorJson("MISSING_FILE", "Envie um arquivo .zip no campo 'file'.", 400);
    }

    const tenantNameRaw = formData.get("tenantName");
    const tenantSlugRaw = formData.get("tenantSlug");
    const arrayBuf = await file.arrayBuffer();

    const conversion = convertHtmlZipToManifestDraft(new Uint8Array(arrayBuf), {
      tenantName:
        typeof tenantNameRaw === "string" && tenantNameRaw.trim()
          ? tenantNameRaw.trim()
          : undefined,
      tenantSlug:
        typeof tenantSlugRaw === "string" && tenantSlugRaw.trim()
          ? tenantSlugRaw.trim()
          : undefined,
    });

    return okJson(conversion, 200, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error, {
      source: "importer",
      path: "/api/backoffice/importer/convert-html",
      method: "POST",
    });
  }
}
