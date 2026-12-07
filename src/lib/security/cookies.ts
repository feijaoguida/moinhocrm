import type { NextResponse } from "next/server";

export const ACCESS_COOKIE_NAME = "rkspace_access";
export const REFRESH_COOKIE_NAME = "rkspace_refresh";
const LEGACY_ACCESS_COOKIE_NAME = "moinhocms_access";
const LEGACY_REFRESH_COOKIE_NAME = "moinhocms_refresh";

export const ACCESS_TOKEN_MAX_AGE_SECONDS = 15 * 60;
export const REFRESH_TOKEN_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

function baseCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

/**
 * Attaches HttpOnly access and refresh cookies to a NextResponse.
 */
export function setAuthCookies(
  response: NextResponse,
  tokens: { accessToken: string; refreshToken: string },
): void {
  response.cookies.set(
    ACCESS_COOKIE_NAME,
    tokens.accessToken,
    baseCookieOptions(ACCESS_TOKEN_MAX_AGE_SECONDS),
  );
  response.cookies.set(
    REFRESH_COOKIE_NAME,
    tokens.refreshToken,
    baseCookieOptions(REFRESH_TOKEN_MAX_AGE_SECONDS),
  );
}

/**
 * Clears authentication cookies on logout or invalidation.
 */
export function clearAuthCookies(response: NextResponse): void {
  response.cookies.set(ACCESS_COOKIE_NAME, "", baseCookieOptions(0));
  response.cookies.set(REFRESH_COOKIE_NAME, "", baseCookieOptions(0));
  response.cookies.set(LEGACY_ACCESS_COOKIE_NAME, "", baseCookieOptions(0));
  response.cookies.set(LEGACY_REFRESH_COOKIE_NAME, "", baseCookieOptions(0));
}
