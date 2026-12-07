import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminTenantRequired } from "@/components/admin/admin-tenant-required";
import { PagesManager } from "@/components/admin/pages-manager";
import { requireAdminPageContext } from "@/modules/auth/admin-page-guard";
import { listPages } from "@/modules/pages/service";

async function AdminPagesContent() {
  const gate = await requireAdminPageContext("pages.read");
  if (gate.status === "no_tenant") {
    return <AdminTenantRequired />;
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell auth={gate.auth} basePath={gate.tenant.basePath} title="Páginas">
        <p className="text-sm text-red-600">Sem permissão para visualizar páginas.</p>
      </AdminShell>
    );
  }
  const { auth, tenant } = gate;

  const pages = await listPages(auth.tenantId);

  return (
    <AdminShell
      auth={auth}
      basePath={tenant.basePath}
      title="Páginas"
      description="Crie, publique, duplique e arquive páginas institucionais do tenant."
    >
      <PagesManager
        initialPages={pages.map((p) => ({
          id: p.id,
          title: p.title,
          slug: p.slug,
          summary: p.summary,
          status: p.status,
          templateKey: p.templateKey,
          seoTitle: p.seoTitle,
          seoDescription: p.seoDescription,
          canonicalUrl: p.canonicalUrl,
          ogImageUrl: p.ogImageUrl,
          robotsIndex: p.robotsIndex,
          robotsFollow: p.robotsFollow,
          scheduledFor: p.scheduledFor ? p.scheduledFor.toISOString() : null,
          updatedAt: p.updatedAt.toISOString(),
        }))}
      />
    </AdminShell>
  );
}

export default function AdminPagesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-zinc-500">Carregando...</div>
      }
    >
      <AdminPagesContent />
    </Suspense>
  );
}
