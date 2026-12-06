import { NextResponse } from "next/server";
import { buildBaseOrigin } from "@/modules/seo/metadata";
import { buildRobotsTxt } from "@/modules/seo/robots";
import { getTenantSiteSettings } from "@/modules/seo/service";
import { resolveTenantByHost } from "@/modules/tenants/resolve-tenant";

export async function GET(request: Request) {
  const host = request.headers.get("host") ?? request.headers.get("x-forwarded-host");
  const tenant = await resolveTenantByHost(host);

  if (!tenant) {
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
    baseOrigin,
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
