import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { DomainsManager } from "@/components/admin/domains-manager";
import { getCurrentAuthContext } from "@/modules/auth/service";
import { listTenantDomains } from "@/modules/domains/service";
import { hasPermission } from "@/server/policies/rbac";

async function AdminDomainsContent() {
  const auth = await getCurrentAuthContext();
  if (!auth) {
    redirect("/admin/login");
  }

  if (!hasPermission(auth, "domains.manage")) {
    return (
      <AdminShell auth={auth} title="Domínios">
        <p className="text-sm text-red-600">Sem permissão para gerenciar domínios do tenant.</p>
      </AdminShell>
    );
  }

  const domains = await listTenantDomains(auth.tenantId);

  return (
    <AdminShell
      auth={auth}
      title="Domínios"
      description="Gerencie os hostnames vinculados a este tenant e o domínio principal."
    >
      <DomainsManager
        initialDomains={domains.map((d) => ({
          ...d,
          verifiedAt: d.verifiedAt ? d.verifiedAt.toISOString() : null,
          createdAt: d.createdAt.toISOString(),
        }))}
      />
    </AdminShell>
  );
}

export default function AdminDomainsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-zinc-500">Carregando...</div>
      }
    >
      <AdminDomainsContent />
    </Suspense>
  );
}
