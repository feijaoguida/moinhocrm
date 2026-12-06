import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { MediaManager } from "@/components/admin/media-manager";
import { getCurrentAuthContext } from "@/modules/auth/service";
import { listMediaAssets } from "@/modules/media/service";
import { hasPermission } from "@/server/policies/rbac";

async function AdminMediaContent() {
  const auth = await getCurrentAuthContext();
  if (!auth) {
    redirect("/admin/login");
  }

  if (!hasPermission(auth, "media.read")) {
    return (
      <AdminShell auth={auth} title="Mídia">
        <p className="text-sm text-red-600">Sem permissão para visualizar a biblioteca de mídia.</p>
      </AdminShell>
    );
  }

  const assets = await listMediaAssets(auth.tenantId);

  return (
    <AdminShell
      auth={auth}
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
