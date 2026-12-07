import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminTenantRequired } from "@/components/admin/admin-tenant-required";
import { MenusManager } from "@/components/admin/menus-manager";
import { requireAdminPageContext } from "@/modules/auth/admin-page-guard";
import { listMenus } from "@/modules/menus/service";
import { listPages } from "@/modules/pages/service";

async function AdminMenusContent() {
  const gate = await requireAdminPageContext(["pages.read", "pages.update", "settings.manage"]);
  if (gate.status === "no_tenant") {
    return <AdminTenantRequired />;
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell auth={gate.auth} basePath={gate.tenant.basePath} title="Menus">
        <p className="text-sm text-red-600">Sem permissão para visualizar menus.</p>
      </AdminShell>
    );
  }
  const { auth, tenant } = gate;

  const [menus, pages] = await Promise.all([listMenus(auth.tenantId), listPages(auth.tenantId)]);

  return (
    <AdminShell
      auth={auth}
      basePath={tenant.basePath}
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
