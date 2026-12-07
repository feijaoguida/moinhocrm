import type { CSSProperties, ReactNode } from "react";
import { AdminSidebarNav } from "@/components/admin/admin-sidebar-nav";
import { ExitSupportModeButton } from "@/components/admin/exit-support-mode-button";
import { withTenantApiPath } from "@/lib/admin/paths";
import type { AuthContext } from "@/modules/auth/types";
import { getTenantSiteSettings } from "@/modules/seo/service";
import { getPublicTenantContext } from "@/modules/tenants/resolve-tenant";
import { normalizeThemeKey, resolveTenantDefaultLogos } from "@/modules/themes/registry";
import { buildThemeCssVars } from "@/modules/themes/tokens";

interface AdminShellProps {
  auth: AuthContext;
  title: string;
  description?: string;
  basePath?: string;
  children: ReactNode;
}

export async function AdminShell({
  auth,
  title,
  description,
  basePath,
  children,
}: AdminShellProps) {
  const [tenantCtx, settings] = await Promise.all([
    basePath !== undefined ? Promise.resolve(null) : getPublicTenantContext(),
    getTenantSiteSettings(auth.tenantId),
  ]);

  const resolvedBasePath = basePath ?? tenantCtx?.basePath ?? "";
  const siteHref = resolvedBasePath || "/";
  const themeKey = normalizeThemeKey(settings.themeKey);
  const themeCssVars = buildThemeCssVars(themeKey, settings.themeTokens);
  const defaultLogos = resolveTenantDefaultLogos(themeKey, auth.tenantSlug);
  const logoUrl = settings.logoMediaId
    ? withTenantApiPath(resolvedBasePath, `/api/media/${settings.logoMediaId}`)
    : defaultLogos.light;

  return (
    <div
      data-tenant-theme={themeKey}
      style={themeCssVars as CSSProperties}
      className="flex min-h-screen bg-[var(--theme-surface-alt,#F2F3F4)] text-[var(--theme-on-surface,#241F21)]"
    >
      <AdminSidebarNav
        tenantName={auth.tenantName}
        userName={auth.name}
        roleName={auth.roleName}
        permissions={auth.permissions}
        basePath={resolvedBasePath}
        logoUrl={logoUrl}
        siteHref={siteHref}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {auth.isImpersonating ? (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--theme-action,#F58321)] px-6 py-2 text-xs font-semibold text-[var(--theme-on-action,#241F21)]">
            <span>
              Modo Suporte Super Admin — Operando no domínio <strong>{auth.tenantName}</strong> (
              {auth.tenantSlug})
            </span>
            <ExitSupportModeButton tenantId={auth.tenantId} />
          </div>
        ) : null}

        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface,#FFFFFF)] px-6 shadow-2xs">
          <div className="min-w-0">
            <h1 className="truncate font-display text-xl font-bold uppercase tracking-tight text-[var(--theme-on-surface,#241F21)] md:text-2xl">
              {title}
            </h1>
            {description ? (
              <p className="truncate text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                {description}
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden rounded-full border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-2.5 py-1 text-xs font-medium text-[var(--theme-text-secondary,#5C5C5C)] sm:inline-block">
              {auth.tenantSlug}
            </span>
            <a
              href={siteHref}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface,#FFFFFF)] px-3 py-1.5 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] transition-colors hover:border-[var(--theme-action,#F58321)] hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
            >
              Ver site ↗
            </a>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
