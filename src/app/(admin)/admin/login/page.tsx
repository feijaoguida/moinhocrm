import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminTenantRequired } from "@/components/admin/admin-tenant-required";
import { LoginForm } from "@/components/admin/login-form";
import { withAdminPath, withTenantApiPath } from "@/lib/admin/paths";
import { getCurrentAuthContext } from "@/modules/auth/service";
import { getPublicTenantContext } from "@/modules/tenants/resolve-tenant";

async function LoginRedirectGate() {
  const tenant = await getPublicTenantContext();
  if (!tenant) {
    return <AdminTenantRequired />;
  }

  const auth = await getCurrentAuthContext({ expectedTenantId: tenant.tenantId });
  if (auth) {
    redirect(withAdminPath(tenant.basePath, ""));
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F2F3F4] px-4 py-12">
      <div className="w-full max-w-sm space-y-6 rounded-xl border border-[#D4D6D9] bg-white p-6 shadow-sm">
        <div className="space-y-1 border-b border-[#D4D6D9] pb-4">
          <p className="text-xs font-bold uppercase tracking-widest text-[#A34C00]">
            {tenant.name}
          </p>
          <h1 className="font-display text-2xl font-bold uppercase tracking-tight text-[#241F21]">
            Acesso administrativo
          </h1>
          <p className="text-sm text-[#5C5C5C]">
            Entre com suas credenciais do domínio{" "}
            <strong className="text-[#241F21]">{tenant.slug}</strong>.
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
        <main className="flex min-h-screen items-center justify-center bg-[#F2F3F4] px-4 py-12">
          <p className="text-sm text-[#5C5C5C]">Verificando sessão atual...</p>
        </main>
      }
    >
      <LoginRedirectGate />
    </Suspense>
  );
}
