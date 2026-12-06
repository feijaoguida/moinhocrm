import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { ArticlesManager } from "@/components/admin/articles-manager";
import { getCurrentAuthContext } from "@/modules/auth/service";
import { listArticleCategories, listArticles } from "@/modules/content/service";
import { hasPermission } from "@/server/policies/rbac";

async function AdminArticlesContent() {
  const auth = await getCurrentAuthContext();
  if (!auth) {
    redirect("/admin/login");
  }

  if (!hasPermission(auth, "pages.read")) {
    return (
      <AdminShell auth={auth} title="Artigos">
        <p className="text-sm text-red-600">Sem permissão para visualizar artigos.</p>
      </AdminShell>
    );
  }

  const [articles, categories] = await Promise.all([
    listArticles(auth.tenantId),
    listArticleCategories(auth.tenantId),
  ]);

  return (
    <AdminShell
      auth={auth}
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
