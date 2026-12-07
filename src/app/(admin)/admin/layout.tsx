import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { getPlatformSettings } from "@/modules/platform/service";
import { getTenantSiteSettings } from "@/modules/seo/service";
import { getPublicTenantContext } from "@/modules/tenants/resolve-tenant";
import { normalizeThemeKey } from "@/modules/themes/registry";
import { buildThemeCssVars } from "@/modules/themes/tokens";

export const metadata: Metadata = {
  title: "Admin · RKSpace",
  robots: {
    index: false,
    follow: false,
  },
};

async function AdminThemeStyleInjector() {
  const tenant = await getPublicTenantContext();
  let vars: Record<string, string>;

  if (tenant) {
    const settings = await getTenantSiteSettings(tenant.tenantId);
    const themeKey = normalizeThemeKey(settings.themeKey);
    vars = buildThemeCssVars(themeKey, settings.themeTokens);
  } else {
    const platform = await getPlatformSettings();
    vars = platform.themeCssVars;
  }

  const declarations = Object.entries(vars)
    .map(([key, value]) => `${key}:${value}`)
    .join(";");
  const css = `[data-tenant-admin-root="true"]{${declarations};}`;
  return <style>{css}</style>;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div
      data-tenant-admin-root="true"
      className="min-h-screen bg-[var(--theme-surface-alt,#F5F7FB)] text-[var(--theme-on-surface,#11182E)]"
    >
      <Suspense fallback={null}>
        <AdminThemeStyleInjector />
      </Suspense>
      {children}
    </div>
  );
}
