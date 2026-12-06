import { cookies } from "next/headers";
import { errorJson, okJson } from "@/lib/http/responses";
import { ACCESS_COOKIE_NAME, clearAuthCookies } from "@/lib/security/cookies";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getClientIp } from "@/lib/security/rate-limit";
import { getAuthContextFromToken, logoutSession } from "@/modules/auth/service";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return errorJson("CSRF_INVALID", "Origem da requisição inválida.", 403);
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE_NAME)?.value;

  if (accessToken) {
    const context = await getAuthContextFromToken(accessToken);
    if (context) {
      await logoutSession({
        sessionId: context.sessionId,
        actorUserId: context.userId,
        tenantId: context.tenantId,
        ipAddress: getClientIp(request),
      });
    }
  }

  const response = okJson({ ok: true }, 200, { "Cache-Control": "no-store" });
  clearAuthCookies(response);
  return response;
}
