/**
 * Builds a tenant-scoped admin page path preserving `basePath` in path-routing mode.
 * Examples:
 * - withAdminPath("/moinhomaquinas", "") -> "/moinhomaquinas/admin"
 * - withAdminPath("/moinhomaquinas", "/pages") -> "/moinhomaquinas/admin/pages"
 * - withAdminPath("", "/login") -> "/admin/login"
 */
export function withAdminPath(basePath: string | null | undefined, subPath = ""): string {
  const cleanBase = basePath ? basePath.replace(/\/+$/, "") : "";
  const cleanSub = subPath ? (subPath.startsWith("/") ? subPath : `/${subPath}`) : "";
  return `${cleanBase}/admin${cleanSub}`;
}

/**
 * Prefixes an API endpoint (`/api/admin/...`, `/api/auth/...`, `/api/media/...`) with the tenant `basePath`.
 */
export function withTenantApiPath(basePath: string | null | undefined, apiPath: string): string {
  const cleanBase = basePath ? basePath.replace(/\/+$/, "") : "";
  const cleanApi = apiPath.startsWith("/") ? apiPath : `/${apiPath}`;
  if (!cleanBase || cleanApi.startsWith(`${cleanBase}/`)) {
    return cleanApi;
  }
  return `${cleanBase}${cleanApi}`;
}

/**
 * Extracts `/<slug>` from a Next.js pathname (SSR- and hydration-safe when paired with `usePathname()`).
 */
export function extractAdminBasePathFromPathname(pathname: string | null | undefined): string {
  if (!pathname) {
    return "";
  }
  const match = pathname.match(/^\/([^/]+)\/admin(?:\/|$)/);
  return match?.[1] ? `/${match[1]}` : "";
}

/**
 * Resolves the tenant basePath from `window.location.pathname` when running inside `/<slug>/admin/**`.
 * Returns `""` when running under a custom domain or subdomain (`/admin/**`).
 */
export function resolveClientTenantBasePath(): string {
  if (typeof window === "undefined") {
    return "";
  }
  return extractAdminBasePathFromPathname(window.location.pathname);
}

/**
 * Drop-in replacement for `fetch` inside `/admin` Client Components that preserves the active tenant
 * `/<slug>` prefix on `/api/admin/...`, `/api/auth/...`, and `/api/media/...` requests.
 */
export function adminFetch(input: string, init?: RequestInit): Promise<Response> {
  const basePath = resolveClientTenantBasePath();
  const url =
    input.startsWith("/api/admin") ||
    input.startsWith("/api/auth") ||
    input.startsWith("/api/media")
      ? withTenantApiPath(basePath, input)
      : input;
  return fetch(url, init);
}
