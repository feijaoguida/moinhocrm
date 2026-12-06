import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { SeoManager } from "@/components/admin/seo-manager";
import { getCurrentAuthContext } from "@/modules/auth/service";
import { getTenantSiteSettings, listRedirects } from "@/modules/seo/service";
import { hasPermission } from "@/server/policies/rbac";

async function AdminSeoContent() {
  const auth = await getCurrentAuthContext();
  if (!auth) {
    redirect("/admin/login");
  }

  if (!hasPermission(auth, "seo.manage")) {
    return (
      <AdminShell auth={auth} title="SEO & Crawlers">
        <p className="text-sm text-red-600">Sem permissão para gerenciar configurações de SEO.</p>
      </AdminShell>
    );
  }

  const [settings, redirects] = await Promise.all([
    getTenantSiteSettings(auth.tenantId),
    listRedirects(auth.tenantId),
  ]);

  return (
    <AdminShell
      auth={auth}
      title="SEO, Crawlers & Redirects"
      description="Configure metadados globais, OAI-SearchBot, GPTBot e redirecionamentos."
    >
      <SeoManager initialSettings={settings} initialRedirects={redirects} />
    </AdminShell>
  );
}

export default function AdminSeoPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-zinc-500">Carregando...</div>
      }
    >
      <AdminSeoContent />
    </Suspense>
  );
}
