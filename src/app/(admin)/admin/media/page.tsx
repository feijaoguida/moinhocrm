import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminTenantRequired } from "@/components/admin/admin-tenant-required";
import { MediaManager } from "@/components/admin/media-manager";
import { requireAdminPageContext } from "@/modules/auth/admin-page-guard";
import { listMediaAssets } from "@/modules/media/service";

async function AdminMediaContent() {
  const gate = await requireAdminPageContext("media.read");
  if (gate.status === "no_tenant") {
    return <AdminTenantRequired />;
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell auth={gate.auth} basePath={gate.tenant.basePath} title="Mídia">
        <p className="text-sm text-red-600">Sem permissão para visualizar a biblioteca de mídia.</p>
      </AdminShell>
    );
  }
  const { auth, tenant } = gate;

  const assets = await listMediaAssets(auth.tenantId);

  return (
    <AdminShell
      auth={auth}
      basePath={tenant.basePath}
      title="Biblioteca de Mídia"
      description="Gerencie imagens e documentos PDF com validação real de assinatura."
    >
      <MediaManager initialAssets={assets} />
    </AdminShell>
  );
}

export default function AdminMediaPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-zinc-500">Carregando...</div>
      }
    >
      <AdminMediaContent />
    </Suspense>
  );
}
