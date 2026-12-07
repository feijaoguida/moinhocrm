import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminTenantRequired } from "@/components/admin/admin-tenant-required";
import { SeoManager } from "@/components/admin/seo-manager";
import { requireAdminPageContext } from "@/modules/auth/admin-page-guard";
import { getTenantSiteSettings, listRedirects } from "@/modules/seo/service";

async function AdminSeoContent() {
  const gate = await requireAdminPageContext("seo.manage");
  if (gate.status === "no_tenant") {
    return <AdminTenantRequired />;
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell auth={gate.auth} basePath={gate.tenant.basePath} title="SEO & Crawlers">
        <p className="text-sm text-red-600">Sem permissão para gerenciar configurações de SEO.</p>
      </AdminShell>
    );
  }
  const { auth, tenant } = gate;

  const [settings, redirects] = await Promise.all([
    getTenantSiteSettings(auth.tenantId),
    listRedirects(auth.tenantId),
  ]);

  return (
    <AdminShell
      auth={auth}
      basePath={tenant.basePath}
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
