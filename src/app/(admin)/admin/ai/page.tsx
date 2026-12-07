import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminTenantRequired } from "@/components/admin/admin-tenant-required";
import { AICopilotManager } from "@/components/admin/ai-copilot-manager";
import { getTenantAIConfig, listAIGenerations } from "@/modules/ai/service";
import { requireAdminPageContext } from "@/modules/auth/admin-page-guard";
import { hasPermission } from "@/server/policies/rbac";

async function AdminAIContent() {
  const gate = await requireAdminPageContext("ai.use");
  if (gate.status === "no_tenant") {
    return <AdminTenantRequired />;
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell auth={gate.auth} basePath={gate.tenant.basePath} title="Assistente de IA">
        <p className="text-sm text-red-600">Sem permissão para utilizar o assistente de IA.</p>
      </AdminShell>
    );
  }
  const { auth, tenant } = gate;

  const [config, generations] = await Promise.all([
    getTenantAIConfig(auth.tenantId),
    listAIGenerations(auth.tenantId),
  ]);

  return (
    <AdminShell
      auth={auth}
      basePath={tenant.basePath}
      title="Copiloto Editorial de IA"
      description="Gere sugestões estruturadas em estado de rascunho para revisão humana obrigatória."
    >
      <AICopilotManager
        initialConfig={config}
        initialGenerations={generations}
        canManageConfig={hasPermission(auth, "ai.manage")}
      />
    </AdminShell>
  );
}

export default function AdminAIPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-zinc-500">Carregando...</div>
      }
    >
      <AdminAIContent />
    </Suspense>
  );
}
