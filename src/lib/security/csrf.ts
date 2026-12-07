import { getServerEnv } from "@/lib/env";

function extractOrigin(rawUrl: string | null): string | null {
  if (!rawUrl) {
    return null;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.origin.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Verifies that a mutating request originates from the configured app origin or matching Host header.
 */
export function verifyCsrfOrigin(request: Request): boolean {
  const requestOrigin =
    extractOrigin(request.headers.get("origin")) ?? extractOrigin(request.headers.get("referer"));

  if (!requestOrigin) {
    return false;
  }

  const allowedOrigins = new Set<string>();

  try {
    allowedOrigins.add(new URL(getServerEnv().APP_URL).origin.toLowerCase());
  } catch {
    // Ignore malformed APP_URL fallback; Host check still applies
  }

  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const proto =
    forwardedProto === "https" || forwardedProto === "http"
      ? forwardedProto
      : process.env.NODE_ENV === "production"
        ? "https"
        : "http";

  const candidateHosts = [
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim(),
    request.headers.get("host")?.trim(),
  ].filter((value): value is string => Boolean(value));

  for (const hostHeader of candidateHosts) {
    const hostOrigin = extractOrigin(`${proto}://${hostHeader}`);
    if (hostOrigin) {
      allowedOrigins.add(hostOrigin);
    }
  }

  return allowedOrigins.has(requestOrigin);
}
