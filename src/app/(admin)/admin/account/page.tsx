import { Suspense } from "react";
import { AccountSecurityForm } from "@/components/admin/account-security-form";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminTenantRequired } from "@/components/admin/admin-tenant-required";
import { requireAdminPageContext } from "@/modules/auth/admin-page-guard";

async function AdminAccountContent() {
  const gate = await requireAdminPageContext();
  if (gate.status === "no_tenant") {
    return <AdminTenantRequired />;
  }
  const { auth, tenant } = gate;

  return (
    <AdminShell
      auth={auth}
      basePath={tenant.basePath}
      title="Minha Conta"
      description="Gerencie a segurança do seu acesso ao painel administrativo."
    >
      <AccountSecurityForm email={auth.email} name={auth.name} />
    </AdminShell>
  );
}

export default function AdminAccountPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-zinc-500">Carregando...</div>
      }
    >
      <AdminAccountContent />
    </Suspense>
  );
}
