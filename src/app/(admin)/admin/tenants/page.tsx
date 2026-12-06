import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { TenantsManager } from "@/components/admin/tenants-manager";
import { getCurrentAuthContext } from "@/modules/auth/service";
import { listAllTenants } from "@/modules/tenants/admin-service";
import { hasPermission } from "@/server/policies/rbac";

async function AdminTenantsContent() {
  const auth = await getCurrentAuthContext();
  if (!auth) {
    redirect("/admin/login");
  }

  if (!auth.isPlatformAdmin || !hasPermission(auth, "tenants.manage")) {
    return (
      <AdminShell auth={auth} title="Tenants da Plataforma">
        <p className="text-sm text-red-600">
          Acesso restrito a administradores da plataforma (Platform Admin).
        </p>
      </AdminShell>
    );
  }

  const tenants = await listAllTenants();

  return (
    <AdminShell
      auth={auth}
      title="Tenants da Plataforma"
      description="Crie novos sites/clientes isolados e alterne entre tenants ativos."
    >
      <TenantsManager initialTenants={tenants} activeTenantId={auth.tenantId} />
    </AdminShell>
  );
}

export default function AdminTenantsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-zinc-500">Carregando...</div>
      }
    >
      <AdminTenantsContent />
    </Suspense>
  );
}
