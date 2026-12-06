import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { MenusManager } from "@/components/admin/menus-manager";
import { getCurrentAuthContext } from "@/modules/auth/service";
import { listMenus } from "@/modules/menus/service";
import { listPages } from "@/modules/pages/service";
import { hasPermission } from "@/server/policies/rbac";

async function AdminMenusContent() {
  const auth = await getCurrentAuthContext();
  if (!auth) {
    redirect("/admin/login");
  }

  if (!hasPermission(auth, "pages.read")) {
    return (
      <AdminShell auth={auth} title="Menus">
        <p className="text-sm text-red-600">Sem permissão para visualizar menus.</p>
      </AdminShell>
    );
  }

  const [menus, pages] = await Promise.all([listMenus(auth.tenantId), listPages(auth.tenantId)]);

  return (
    <AdminShell
      auth={auth}
      title="Menus de Navegação"
      description="Configure os links do cabeçalho e rodapé com reordenação e seleção de páginas."
    >
      <MenusManager
        initialMenus={menus}
        availablePages={pages.map((p) => ({
          title: p.title,
          href: p.slug === "home" ? "/" : `/${p.slug}`,
        }))}
      />
    </AdminShell>
  );
}

export default function AdminMenusPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-zinc-500">Carregando...</div>
      }
    >
      <AdminMenusContent />
    </Suspense>
  );
}
