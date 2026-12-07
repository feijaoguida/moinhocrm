import { redirect } from "next/navigation";
import { Suspense, type CSSProperties } from "react";
import { AdminTenantRequired } from "@/components/admin/admin-tenant-required";
import { LoginForm } from "@/components/admin/login-form";
import { withAdminPath, withTenantApiPath } from "@/lib/admin/paths";
import { getCurrentAuthContext } from "@/modules/auth/service";
import { getTenantSiteSettings } from "@/modules/seo/service";
import { getPublicTenantContext } from "@/modules/tenants/resolve-tenant";
import { normalizeThemeKey, resolveTenantDefaultLogos } from "@/modules/themes/registry";
import { buildThemeCssVars } from "@/modules/themes/tokens";

async function LoginRedirectGate() {
  const tenant = await getPublicTenantContext();
  if (!tenant) {
    return <AdminTenantRequired />;
  }

  const [auth, settings] = await Promise.all([
    getCurrentAuthContext({ expectedTenantId: tenant.tenantId }),
    getTenantSiteSettings(tenant.tenantId),
  ]);
  if (auth) {
    redirect(withAdminPath(tenant.basePath, ""));
  }

  const themeKey = normalizeThemeKey(settings.themeKey);
  const themeCssVars = buildThemeCssVars(themeKey, settings.themeTokens);
  const defaultLogos = resolveTenantDefaultLogos(themeKey, tenant.slug);
  const logoUrl = settings.logoMediaId
    ? withTenantApiPath(tenant.basePath, `/api/media/${settings.logoMediaId}`)
    : defaultLogos.light;

  return (
    <main
      data-tenant-theme={themeKey}
      style={themeCssVars as CSSProperties}
      className="flex min-h-screen items-center justify-center bg-[var(--theme-surface-alt,#F2F3F4)] px-4 py-12"
    >
      <div className="w-full max-w-sm space-y-6 rounded-xl border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface,#FFFFFF)] p-6 shadow-sm">
        <div className="space-y-2 border-b border-[var(--theme-outline,#D4D6D9)] pb-4">
          {logoUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={logoUrl} alt={tenant.name} className="h-9 w-auto object-contain" />
          ) : null}
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--theme-action,#F58321)]">
            {tenant.name}
          </p>
          <h1 className="font-display text-2xl font-bold uppercase tracking-tight text-[var(--theme-on-surface,#241F21)]">
            Acesso administrativo
          </h1>
          <p className="text-sm text-[var(--theme-text-secondary,#5C5C5C)]">
            Entre com suas credenciais do domínio{" "}
            <strong className="text-[var(--theme-on-surface,#241F21)]">{tenant.slug}</strong>.
          </p>
        </div>

        <LoginForm
          redirectTo={withAdminPath(tenant.basePath, "")}
          loginEndpoint={withTenantApiPath(tenant.basePath, "/api/auth/login")}
          forgotPasswordHref={withAdminPath(tenant.basePath, "/forgot-password")}
        />
      </div>
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[var(--theme-surface-alt,#F5F7FB)] px-4 py-12">
          <p className="text-sm text-[var(--theme-text-secondary,#475569)]">
            Verificando sessão atual...
          </p>
        </main>
      }
    >
      <LoginRedirectGate />
    </Suspense>
  );
}
