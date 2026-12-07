import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { executeStructuredSiteImport } from "@/modules/importer/structured-importer";
import { requirePlatformAdmin } from "@/server/policies/rbac";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  try {
    const auth = await requirePlatformAdmin();
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return errorJson("MISSING_FILE", "Envie um arquivo .zip no campo 'file'.", 400);
    }

    const modeRaw = formData.get("mode");
    const mode = modeRaw === "update" ? "update" : "create";
    const targetTenantSlugRaw = formData.get("targetTenantSlug");
    const targetTenantSlug =
      typeof targetTenantSlugRaw === "string" && targetTenantSlugRaw.trim()
        ? targetTenantSlugRaw.trim()
        : undefined;
    const dryRunConfirmed = formData.get("dryRunConfirmed") === "true";

    const manifestOverrideRaw = formData.get("manifestOverride");
    let manifestOverride: unknown;
    if (typeof manifestOverrideRaw === "string" && manifestOverrideRaw.trim()) {
      try {
        manifestOverride = JSON.parse(manifestOverrideRaw);
      } catch {
        return errorJson("INVALID_MANIFEST_JSON", "JSON de manifestOverride inválido.", 400);
      }
    }

    const arrayBuf = await file.arrayBuffer();
    const result = await executeStructuredSiteImport(
      auth,
      new Uint8Array(arrayBuf),
      {
        mode,
        targetTenantSlug,
        dryRunConfirmed,
        manifestOverride,
      },
      getClientIp(request),
    );

    return okJson({ result }, 201, { "Cache-Control": "no-store" });
  } catch (error) {
    return handleRouteError(error, {
      source: "importer",
      path: "/api/backoffice/importer/execute",
      method: "POST",
    });
  }
}
