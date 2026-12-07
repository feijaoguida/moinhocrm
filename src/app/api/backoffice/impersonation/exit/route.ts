import { cookies } from "next/headers";
import { errorJson, okJson } from "@/lib/http/responses";
import { handleRouteError } from "@/lib/http/route-errors";
import { ACCESS_COOKIE_NAME, ACCESS_TOKEN_MAX_AGE_SECONDS } from "@/lib/security/cookies";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { exitTenantImpersonation } from "@/modules/backoffice/service";
import { requirePlatformAdmin } from "@/server/policies/rbac";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }
  try {
    const auth = await requirePlatformAdmin();
    const result = await exitTenantImpersonation(auth, getClientIp(request));

    const cookieStore = await cookies();
    cookieStore.set(ACCESS_COOKIE_NAME, result.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: ACCESS_TOKEN_MAX_AGE_SECONDS,
    });

    return okJson({ ok: true, previousTenantId: result.previousTenantId }, 200, {
      "Cache-Control": "no-store",
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
