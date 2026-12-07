import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACCESS_COOKIE_NAME } from "@/lib/security/cookies";
import { getAnySessionFromToken, getPlatformAuthContextFromToken } from "@/modules/auth/service";
import type { PlatformAuthContext } from "@/modules/auth/types";

export type BackofficePageAuthResult =
  { status: "ok"; auth: PlatformAuthContext } | { status: "forbidden" };

export async function requireBackofficePageAuth(): Promise<BackofficePageAuthResult> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  if (!token) {
    redirect("/backoffice/login");
  }

  const anySession = await getAnySessionFromToken(token);
  if (!anySession) {
    redirect("/backoffice/login");
  }

  if (!anySession.isPlatformAdmin) {
    return { status: "forbidden" };
  }

  const auth = await getPlatformAuthContextFromToken(token);
  if (!auth) {
    redirect("/backoffice/login");
  }

  return { status: "ok", auth };
}
