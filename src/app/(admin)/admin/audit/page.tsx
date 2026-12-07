import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminTenantRequired } from "@/components/admin/admin-tenant-required";
import { AuditViewer } from "@/components/admin/audit-viewer";
import { listAuditLogs } from "@/modules/audit/service";
import { requireAdminPageContext } from "@/modules/auth/admin-page-guard";

async function AdminAuditContent() {
  const gate = await requireAdminPageContext("audit.read");
  if (gate.status === "no_tenant") {
    return <AdminTenantRequired />;
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell auth={gate.auth} basePath={gate.tenant.basePath} title="Auditoria">
        <p className="text-sm text-red-600">Sem permissão para consultar logs de auditoria.</p>
      </AdminShell>
    );
  }
  const { auth, tenant } = gate;

  const logs = await listAuditLogs(auth.tenantId, { limit: 60 });

  return (
    <AdminShell
      auth={auth}
      basePath={tenant.basePath}
      title="Trilha de Auditoria"
      description="Histórico imutável de ações administrativas, publicações, logins e alterações de governança."
    >
      <AuditViewer
        initialLogs={logs.map((l) => ({
          id: l.id,
          action: l.action,
          resource: l.resource,
          resourceId: l.resourceId,
          metadata: l.metadata,
          ipAddress: l.ipAddress,
          createdAt: l.createdAt.toISOString(),
          actorUser: l.actorUser,
        }))}
      />
    </AdminShell>
  );
}

export default function AdminAuditPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-zinc-500">Carregando...</div>
      }
    >
      <AdminAuditContent />
    </Suspense>
  );
}
