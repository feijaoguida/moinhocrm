import { NextResponse } from "next/server";
import { buildSaasRootSitemapXml } from "@/modules/saas/seo";
import { buildBaseOrigin } from "@/modules/seo/metadata";
import { getTenantSiteSettings } from "@/modules/seo/service";
import { buildTenantSitemapEntries, renderSitemapXml } from "@/modules/seo/sitemap";
import { extractPrimaryHostHeader } from "@/modules/tenants/proxy-routing";
import { isPlatformRootRequest, resolveTenantFromHeaders } from "@/modules/tenants/resolve-tenant";

export async function GET(request: Request) {
  const host = extractPrimaryHostHeader(request.headers);
  const tenant = await resolveTenantFromHeaders(request.headers);

  if (!tenant) {
    const platformRoot = isPlatformRootRequest(request.headers);
    if (platformRoot.isRoot) {
      const baseOrigin = buildBaseOrigin(platformRoot.rawHost || "localhost:3000");
      return new NextResponse(buildSaasRootSitemapXml(baseOrigin), {
        status: 200,
        headers: {
          "Content-Type": "application/xml; charset=utf-8",
          "Cache-Control": "public, max-age=300",
        },
      });
    }

    return new NextResponse(renderSitemapXml([]), {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  const settings = await getTenantSiteSettings(tenant.tenantId);
  if (!settings.allowSearchIndexing) {
    return new NextResponse(renderSitemapXml([]), {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  const baseOrigin = buildBaseOrigin(host?.trim().toLowerCase() || tenant.hostname);
  const entries = await buildTenantSitemapEntries(
    tenant.tenantId,
    `${baseOrigin}${tenant.basePath}`,
  );

  return new NextResponse(renderSitemapXml(entries), {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
