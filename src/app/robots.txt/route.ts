import { NextResponse } from "next/server";
import { buildSaasRootRobotsTxt } from "@/modules/saas/seo";
import { buildBaseOrigin } from "@/modules/seo/metadata";
import { buildRobotsTxt } from "@/modules/seo/robots";
import { getTenantSiteSettings } from "@/modules/seo/service";
import { extractPrimaryHostHeader } from "@/modules/tenants/proxy-routing";
import { isPlatformRootRequest, resolveTenantFromHeaders } from "@/modules/tenants/resolve-tenant";

export async function GET(request: Request) {
  const host = extractPrimaryHostHeader(request.headers);
  const tenant = await resolveTenantFromHeaders(request.headers);

  if (!tenant) {
    const platformRoot = isPlatformRootRequest(request.headers);
    if (platformRoot.isRoot) {
      const baseOrigin = buildBaseOrigin(platformRoot.rawHost || "localhost:3000");
      return new NextResponse(buildSaasRootRobotsTxt(baseOrigin), {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "public, max-age=300",
        },
      });
    }

    return new NextResponse("User-agent: *\nDisallow: /\n", {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  const settings = await getTenantSiteSettings(tenant.tenantId);
  const baseOrigin = buildBaseOrigin(host?.trim().toLowerCase() || tenant.hostname);
  const body = buildRobotsTxt({
    baseOrigin: `${baseOrigin}${tenant.basePath}`,
    allowSearchIndexing: settings.allowSearchIndexing,
    allowOaiSearchBot: settings.allowOaiSearchBot,
    allowGptBot: settings.allowGptBot,
  });

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
