import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminTenantRequired } from "@/components/admin/admin-tenant-required";
import { LeadsManager } from "@/components/admin/leads-manager";
import { requireAdminPageContext } from "@/modules/auth/admin-page-guard";
import { listLeads } from "@/modules/leads/service";

async function AdminLeadsContent() {
  const gate = await requireAdminPageContext("leads.read");
  if (gate.status === "no_tenant") {
    return <AdminTenantRequired />;
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell auth={gate.auth} basePath={gate.tenant.basePath} title="Leads">
        <p className="text-sm text-red-600">Sem permissão para visualizar leads.</p>
      </AdminShell>
    );
  }
  const { auth, tenant } = gate;

  const leads = await listLeads(auth.tenantId);

  return (
    <AdminShell
      auth={auth}
      basePath={tenant.basePath}
      title="Leads & Solicitações de Orçamento"
      description="Acompanhe contatos comerciais recebidos pelo site público."
    >
      <LeadsManager
        initialLeads={leads.map((lead) => ({
          id: lead.id,
          name: lead.name,
          email: lead.email,
          phone: lead.phone,
          company: lead.company,
          source: lead.source,
          originPath: lead.originPath,
          status: lead.status,
          message: lead.message,
          notes: lead.notes,
          consentAccepted: lead.consentAccepted,
          createdAt: lead.createdAt.toISOString(),
          product: lead.product ? { name: lead.product.name } : null,
        }))}
      />
    </AdminShell>
  );
}

export default function AdminLeadsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-zinc-500">Carregando...</div>
      }
    >
      <AdminLeadsContent />
    </Suspense>
  );
}
