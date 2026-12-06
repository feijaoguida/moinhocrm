import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { LeadsManager } from "@/components/admin/leads-manager";
import { getCurrentAuthContext } from "@/modules/auth/service";
import { listLeads } from "@/modules/leads/service";
import { hasPermission } from "@/server/policies/rbac";

async function AdminLeadsContent() {
  const auth = await getCurrentAuthContext();
  if (!auth) {
    redirect("/admin/login");
  }

  if (!hasPermission(auth, "leads.read")) {
    return (
      <AdminShell auth={auth} title="Leads">
        <p className="text-sm text-red-600">Sem permissão para visualizar leads.</p>
      </AdminShell>
    );
  }

  const leads = await listLeads(auth.tenantId);

  return (
    <AdminShell
      auth={auth}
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
