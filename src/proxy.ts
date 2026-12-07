import { ErrorLogLevel } from "@prisma/client";
import { NextResponse, type NextRequest } from "next/server";
import { getServerEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { recordSystemError } from "@/modules/error-logs/service";
import {
  decideProxyRouting,
  extractPrimaryHostHeader,
  INTERNAL_TENANT_BASE_PATH_HEADER,
  INTERNAL_TENANT_HEADERS,
  INTERNAL_TENANT_SLUG_HEADER,
} from "@/modules/tenants/proxy-routing";

export async function proxy(request: NextRequest) {
  // Always strip client-supplied tenant headers before any routing decision
  const cleanedHeaders = new Headers(request.headers);
  for (const headerName of INTERNAL_TENANT_HEADERS) {
    cleanedHeaders.delete(headerName);
  }

  const env = getServerEnv();
  const rawHost = extractPrimaryHostHeader(request.headers);

  const decision = await decideProxyRouting({
    hostname: rawHost,
    pathname: request.nextUrl.pathname,
    search: request.nextUrl.search,
    env,
    tenantSlugExists: async (slug) => {
      try {
        const tenant = await prisma.tenant.findUnique({
          where: { slug },
          select: { id: true },
        });
        return Boolean(tenant);
      } catch (error) {
        console.error("[proxy] tenant lookup error:", error);
        void recordSystemError({
          level: ErrorLogLevel.ERROR,
          source: "proxy",
          code: "TENANT_LOOKUP_ERROR",
          path: request.nextUrl.pathname,
          method: request.method,
          error,
        });
        return false;
      }
    },
  });

  if (decision.action === "redirect") {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = decision.destinationPathname;
    redirectUrl.search = decision.destinationSearch;
    return NextResponse.redirect(redirectUrl, decision.status);
  }

  if (decision.action === "rewrite") {
    cleanedHeaders.set(INTERNAL_TENANT_SLUG_HEADER, decision.tenantSlug);
    cleanedHeaders.set(INTERNAL_TENANT_BASE_PATH_HEADER, decision.basePath);

    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = decision.rewritePathname;
    return NextResponse.rewrite(rewriteUrl, {
      request: {
        headers: cleanedHeaders,
      },
    });
  }

  return NextResponse.next({
    request: {
      headers: cleanedHeaders,
    },
  });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|woff2?)$).*)",
  ],
};
