import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminTenantRequired } from "@/components/admin/admin-tenant-required";
import { ProductsManager } from "@/components/admin/products-manager";
import { requireAdminPageContext } from "@/modules/auth/admin-page-guard";
import { listCategories, listProducts } from "@/modules/products/service";

async function AdminProductsContent() {
  const gate = await requireAdminPageContext(["products.read", "products.manage"]);
  if (gate.status === "no_tenant") {
    return <AdminTenantRequired />;
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell auth={gate.auth} basePath={gate.tenant.basePath} title="Produtos">
        <p className="text-sm text-red-600">Sem permissão para visualizar o catálogo.</p>
      </AdminShell>
    );
  }
  const { auth, tenant } = gate;

  const [categories, products] = await Promise.all([
    listCategories(auth.tenantId),
    listProducts(auth.tenantId),
  ]);

  return (
    <AdminShell
      auth={auth}
      basePath={tenant.basePath}
      title="Catálogo Industrial"
      description="Gerencie categorias e fichas técnicas de equipamentos."
    >
      <ProductsManager initialCategories={categories} initialProducts={products} />
    </AdminShell>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-zinc-500">Carregando...</div>
      }
    >
      <AdminProductsContent />
    </Suspense>
  );
}
