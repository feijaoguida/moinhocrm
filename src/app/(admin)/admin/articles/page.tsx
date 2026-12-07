import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminTenantRequired } from "@/components/admin/admin-tenant-required";
import { ArticlesManager } from "@/components/admin/articles-manager";
import { requireAdminPageContext } from "@/modules/auth/admin-page-guard";
import { listArticleCategories, listArticles } from "@/modules/content/service";

async function AdminArticlesContent() {
  const gate = await requireAdminPageContext("pages.read");
  if (gate.status === "no_tenant") {
    return <AdminTenantRequired />;
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell auth={gate.auth} basePath={gate.tenant.basePath} title="Artigos">
        <p className="text-sm text-red-600">Sem permissão para visualizar artigos.</p>
      </AdminShell>
    );
  }
  const { auth, tenant } = gate;

  const [articles, categories] = await Promise.all([
    listArticles(auth.tenantId),
    listArticleCategories(auth.tenantId),
  ]);

  return (
    <AdminShell
      auth={auth}
      basePath={tenant.basePath}
      title="Artigos Técnicos"
      description="Crie, edite, organize por categoria e publique conteúdos editoriais com Rich Text."
    >
      <ArticlesManager
        initialArticles={articles.map((a) => ({
          ...a,
          scheduledFor: a.scheduledFor ? a.scheduledFor.toISOString() : null,
        }))}
        initialCategories={categories}
      />
    </AdminShell>
  );
}

export default function AdminArticlesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-zinc-500">Carregando...</div>
      }
    >
      <AdminArticlesContent />
    </Suspense>
  );
}
