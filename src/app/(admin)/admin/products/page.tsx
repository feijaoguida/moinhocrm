import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { ProductsManager } from "@/components/admin/products-manager";
import { getCurrentAuthContext } from "@/modules/auth/service";
import { listCategories, listProducts } from "@/modules/products/service";
import { hasPermission } from "@/server/policies/rbac";

async function AdminProductsContent() {
  const auth = await getCurrentAuthContext();
  if (!auth) {
    redirect("/admin/login");
  }

  if (!hasPermission(auth, "products.read")) {
    return (
      <AdminShell auth={auth} title="Produtos">
        <p className="text-sm text-red-600">Sem permissão para visualizar o catálogo.</p>
      </AdminShell>
    );
  }

  const [categories, products] = await Promise.all([
    listCategories(auth.tenantId),
    listProducts(auth.tenantId),
  ]);

  return (
    <AdminShell
      auth={auth}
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
