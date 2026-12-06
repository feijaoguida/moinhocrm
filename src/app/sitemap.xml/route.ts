import { NextResponse } from "next/server";
import { buildBaseOrigin } from "@/modules/seo/metadata";
import { getTenantSiteSettings } from "@/modules/seo/service";
import { buildTenantSitemapEntries, renderSitemapXml } from "@/modules/seo/sitemap";
import { resolveTenantByHost } from "@/modules/tenants/resolve-tenant";

export async function GET(request: Request) {
  const host = request.headers.get("host") ?? request.headers.get("x-forwarded-host");
  const tenant = await resolveTenantByHost(host);

  if (!tenant) {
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
  const entries = await buildTenantSitemapEntries(tenant.tenantId, baseOrigin);

  return new NextResponse(renderSitemapXml(entries), {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
