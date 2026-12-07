"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AiAssistButton } from "@/components/admin/ai-assist-button";
import { MediaPickerModal } from "@/components/admin/media-picker";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { SeoFieldsPanel, type SeoFieldsValue } from "@/components/admin/seo-fields-panel";
import { adminFetch, extractAdminBasePathFromPathname, withTenantApiPath } from "@/lib/admin/paths";

export interface CategoryRow {
  id: string;
  parentId?: string | null;
  name: string;
  slug: string;
  description?: string | null;
  position?: number;
  seoTitle?: string | null;
  seoDescription?: string | null;
  _count: { products: number; children: number };
}

export interface ProductSpecInput {
  label: string;
  value: string;
  unit?: string;
}

export interface ProductImageRow {
  mediaAssetId: string;
  isPrimary: boolean;
  position: number;
  mediaAsset?: { originalFilename: string; altText?: string | null };
}

export interface ProductDocumentRow {
  mediaAssetId: string;
  title: string;
  position: number;
  mediaAsset?: { originalFilename: string };
}

export interface ProductRow {
  id: string;
  name: string;
  slug: string;
  summary: string | null;
  descriptionSanitized?: string | null;
  application?: string | null;
  highlights?: unknown;
  specifications?: unknown;
  status: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
  robotsIndex?: boolean;
  robotsFollow?: boolean;
  category: { id: string; name: string; slug: string } | null;
  images?: ProductImageRow[];
  documents?: ProductDocumentRow[];
}

function parseHighlights(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function parseSpecifications(value: unknown): ProductSpecInput[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (item): item is { label: string; value: string; unit?: string } =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as Record<string, unknown>).label === "string" &&
        typeof (item as Record<string, unknown>).value === "string",
    )
    .map((item) => ({
      label: item.label,
      value: item.value,
      unit: typeof item.unit === "string" ? item.unit : "",
    }));
}

export function ProductsManager({
  initialCategories,
  initialProducts,
}: {
  initialCategories: CategoryRow[];
  initialProducts: ProductRow[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const basePath = extractAdminBasePathFromPathname(pathname);
  const [categories, setCategories] = useState<CategoryRow[]>(initialCategories);
  const [products, setProducts] = useState<ProductRow[]>(initialProducts);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PUBLISHED" | "DRAFT">("ALL");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [catName, setCatName] = useState("");
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState("");
  const [editingCatParentId, setEditingCatParentId] = useState("");
  const [editingCatPosition, setEditingCatPosition] = useState(0);
  const [editingCatDescription, setEditingCatDescription] = useState("");
  const [editingCatSeoTitle, setEditingCatSeoTitle] = useState("");
  const [editingCatSeoDesc, setEditingCatSeoDesc] = useState("");

  // Slide-over drawer state for Create & Edit
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [originalProdSlug, setOriginalProdSlug] = useState("");
  const [originalProdStatus, setOriginalProdStatus] = useState("DRAFT");
  const [createRedirectOnSlugChange, setCreateRedirectOnSlugChange] = useState(true);
  const [prodName, setProdName] = useState("");
  const [prodSlug, setProdSlug] = useState("");
  const [prodCategoryId, setProdCategoryId] = useState("");
  const [prodStatus, setProdStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [prodSummary, setProdSummary] = useState("");
  const [prodDescriptionHtml, setProdDescriptionHtml] = useState("");
  const [prodApplication, setProdApplication] = useState("");
  const [prodHighlights, setProdHighlights] = useState<string[]>([]);
  const [prodSpecs, setProdSpecs] = useState<ProductSpecInput[]>([]);
  const [prodImages, setProdImages] = useState<ProductImageRow[]>([]);
  const [prodDocs, setProdDocs] = useState<ProductDocumentRow[]>([]);
  const [prodSeo, setProdSeo] = useState<SeoFieldsValue>({
    seoTitle: "",
    seoDescription: "",
    robotsIndex: true,
    robotsFollow: true,
  });

  const [imagePickerOpen, setImagePickerOpen] = useState(false);
  const [docPickerOpen, setDocPickerOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function reloadAll() {
    const [catsRes, prodsRes] = await Promise.all([
      adminFetch("/api/admin/categories"),
      adminFetch("/api/admin/products"),
    ]);
    if (catsRes.ok) {
      const body = (await catsRes.json()) as { categories: CategoryRow[] };
      setCategories(body.categories);
    }
    if (prodsRes.ok) {
      const body = (await prodsRes.json()) as { products: ProductRow[] };
      setProducts(body.products);
    }
    router.refresh();
  }

  function openCreateDrawer() {
    setEditingId(null);
    setProdName("");
    setProdSlug("");
    setProdCategoryId("");
    setProdStatus("DRAFT");
    setProdSummary("");
    setProdDescriptionHtml("<p></p>");
    setProdApplication("");
    setProdHighlights([]);
    setProdSpecs([{ label: "", value: "", unit: "" }]);
    setProdImages([]);
    setProdDocs([]);
    setProdSeo({ seoTitle: "", seoDescription: "", robotsIndex: true, robotsFollow: true });
    setErrorMessage(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(product: ProductRow) {
    setEditingId(product.id);
    setOriginalProdSlug(product.slug);
    setOriginalProdStatus(product.status);
    setCreateRedirectOnSlugChange(true);
    setProdName(product.name);
    setProdSlug(product.slug);
    setProdCategoryId(product.category?.id ?? "");
    setProdStatus(product.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT");
    setProdSummary(product.summary ?? "");
    setProdDescriptionHtml(product.descriptionSanitized || "<p></p>");
    setProdApplication(product.application ?? "");
    setProdHighlights(parseHighlights(product.highlights));
    const parsedSpecs = parseSpecifications(product.specifications);
    setProdSpecs(parsedSpecs.length > 0 ? parsedSpecs : []);
    setProdImages(product.images ?? []);
    setProdDocs(product.documents ?? []);
    setProdSeo({
      seoTitle: product.seoTitle ?? "",
      seoDescription: product.seoDescription ?? "",
      robotsIndex: product.robotsIndex ?? true,
      robotsFollow: product.robotsFollow ?? true,
    });
    setErrorMessage(null);
    setDrawerOpen(true);
  }

  async function handleSaveProduct(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setMessage(null);
    setIsSaving(true);

    try {
      const cleanedHighlights = prodHighlights.map((item) => item.trim()).filter(Boolean);
      const cleanedSpecs = prodSpecs
        .filter((s) => s.label.trim() && s.value.trim())
        .map((s) => ({
          label: s.label.trim(),
          value: s.value.trim(),
          unit: s.unit?.trim() || undefined,
        }));

      const normalizedImages = prodImages.map((img, idx) => ({
        mediaAssetId: img.mediaAssetId,
        isPrimary: img.isPrimary || (idx === 0 && !prodImages.some((i) => i.isPrimary)),
        position: idx,
      }));
      const normalizedDocs = prodDocs
        .filter((d) => d.title.trim())
        .map((doc, idx) => ({
          mediaAssetId: doc.mediaAssetId,
          title: doc.title.trim(),
          position: idx,
        }));

      const payload = {
        name: prodName,
        slug: prodSlug.trim() || undefined,
        categoryId: prodCategoryId || null,
        summary: prodSummary.trim() || null,
        descriptionHtml: prodDescriptionHtml.trim() || null,
        application: prodApplication.trim() || null,
        highlights: cleanedHighlights,
        specifications: cleanedSpecs,
        images: normalizedImages,
        documents: normalizedDocs,
        status: prodStatus,
        seoTitle: prodSeo.seoTitle.trim() || null,
        seoDescription: prodSeo.seoDescription.trim() || null,
        robotsIndex: prodSeo.robotsIndex,
        robotsFollow: prodSeo.robotsFollow,
        ...(editingId ? { createRedirectOnSlugChange } : {}),
      };

      const url = editingId ? `/api/admin/products/${editingId}` : "/api/admin/products";
      const method = editingId ? "PATCH" : "POST";

      const res = await adminFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setErrorMessage(body?.error?.message ?? "Erro ao salvar equipamento.");
        return;
      }

      setDrawerOpen(false);
      setMessage(editingId ? "Equipamento atualizado com sucesso!" : "Equipamento criado!");
      await reloadAll();
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggleStatus(product: ProductRow) {
    setErrorMessage(null);
    const nextStatus = product.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await adminFetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setMessage(nextStatus === "PUBLISHED" ? "Equipamento publicado." : "Movido para rascunho.");
      await reloadAll();
    }
  }

  async function handleDeleteProduct(product: ProductRow) {
    if (!window.confirm(`Deseja excluir "${product.name}"?`)) {
      return;
    }
    setErrorMessage(null);
    const res = await adminFetch(`/api/admin/products/${product.id}`, { method: "DELETE" });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      setErrorMessage(body?.error?.message ?? "Não foi possível excluir o equipamento.");
      return;
    }
    setMessage("Equipamento removido.");
    await reloadAll();
  }

  async function handleCreateCategory(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    const res = await adminFetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: catName }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      setErrorMessage(body?.error?.message ?? "Erro ao criar categoria.");
      return;
    }
    setCatName("");
    setMessage("Categoria adicionada.");
    await reloadAll();
  }

  async function handleUpdateCategory(id: string) {
    if (!editingCatName.trim()) return;
    setErrorMessage(null);
    const res = await adminFetch(`/api/admin/categories/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editingCatName.trim(),
        parentId: editingCatParentId || null,
        position: Number.isFinite(editingCatPosition) ? editingCatPosition : 0,
        description: editingCatDescription.trim() || null,
        seoTitle: editingCatSeoTitle.trim() || null,
        seoDescription: editingCatSeoDesc.trim() || null,
      }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      setErrorMessage(body?.error?.message ?? "Erro ao atualizar categoria.");
      return;
    }
    setEditingCatId(null);
    setMessage("Categoria atualizada.");
    await reloadAll();
  }

  async function handleDeleteCategory(id: string) {
    setErrorMessage(null);
    const res = await adminFetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      setErrorMessage(body?.error?.message ?? "Não foi possível excluir categoria.");
      return;
    }
    setMessage("Categoria removida.");
    await reloadAll();
  }

  function moveImage(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= prodImages.length) return;
    const next = [...prodImages];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setProdImages(next);
  }

  function setPrimaryImage(index: number) {
    setProdImages((prev) => prev.map((img, i) => ({ ...img, isPrimary: i === index })));
  }

  const filteredProducts = products.filter((p) => {
    if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
    if (categoryFilter && p.category?.id !== categoryFilter) return false;
    if (search.trim()) {
      const term = search.toLowerCase();
      return (
        p.name.toLowerCase().includes(term) ||
        p.slug.toLowerCase().includes(term) ||
        (p.category?.name ?? "").toLowerCase().includes(term)
      );
    }
    return true;
  });

  const inputCls =
    "w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none focus:ring-1 focus:ring-[var(--theme-action,#F58321)]";

  return (
    <div className="space-y-6">
      {message ? (
        <p
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800"
        >
          {message}
        </p>
      ) : null}

      {errorMessage ? (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700"
        >
          {errorMessage}
        </p>
      ) : null}

      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "ALL", label: `Todos (${products.length})` },
              {
                key: "PUBLISHED",
                label: `Publicados (${products.filter((p) => p.status === "PUBLISHED").length})`,
              },
              {
                key: "DRAFT",
                label: `Rascunhos (${products.filter((p) => p.status !== "PUBLISHED").length})`,
              },
            ] as const
          ).map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={() => setStatusFilter(pill.key)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === pill.key
                  ? "bg-[var(--theme-primary,#241F21)] text-white"
                  : "bg-[var(--theme-surface-alt,#F2F3F4)] text-[var(--theme-text-secondary,#5C5C5C)] hover:text-[var(--theme-on-surface,#241F21)]"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar equipamento..."
            className="w-52 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-3 py-1.5 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:bg-white focus:outline-none"
          />
          <select
            aria-label="Filtrar por categoria"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-3 py-1.5 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
          >
            <option value="">Todas as categorias</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={openCreateDrawer}
            className="rounded-md bg-[var(--theme-action,#F58321)] px-4 py-2 text-xs font-bold uppercase tracking-wide text-[var(--theme-on-action,#241F21)] hover:opacity-90"
          >
            + Novo Equipamento
          </button>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="overflow-x-auto rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white lg:col-span-9">
          {filteredProducts.length === 0 ? (
            <p className="p-8 text-center text-sm text-[var(--theme-text-secondary,#5C5C5C)]">
              Nenhum equipamento encontrado para este filtro.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)]">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                    Equipamento
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                    Categoria
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                    Mídia / Specs
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                    Status
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--theme-outline,#D4D6D9)]">
                {filteredProducts.map((product) => {
                  const specsCount = parseSpecifications(product.specifications).length;
                  const imgsCount = product.images?.length ?? 0;
                  const docsCount = product.documents?.length ?? 0;
                  const isPublished = product.status === "PUBLISHED";
                  return (
                    <tr key={product.id} className="hover:bg-[var(--theme-surface-alt,#F2F3F4)]/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[var(--theme-on-surface,#241F21)]">
                          {product.name}
                        </p>
                        <p className="font-mono text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                          /{product.slug}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {product.category ? (
                          <span className="rounded bg-[var(--theme-surface-alt,#F2F3F4)] px-2 py-0.5 text-xs font-medium text-[var(--theme-on-surface,#241F21)]">
                            {product.category.name}
                          </span>
                        ) : (
                          <span className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                            —
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--theme-text-secondary,#5C5C5C)] tabular-nums">
                        {imgsCount} foto(s) · {docsCount} PDF · {specsCount} specs
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            isPublished
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {isPublished ? "Publicado" : "Rascunho"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditDrawer(product)}
                            className="rounded bg-[var(--theme-primary,#241F21)] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#2E282A]"
                          >
                            Editar
                          </button>
                          {isPublished ? (
                            <a
                              href={`/equipamentos/${product.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2 py-1 text-xs font-medium text-[var(--theme-on-surface,#241F21)] hover:border-[var(--theme-action,#F58321)]"
                            >
                              Ver ↗
                            </a>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(product)}
                            className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2 py-1 text-xs font-medium text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
                          >
                            {isPublished ? "Rascunho" : "Publicar"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(product)}
                            className="rounded border border-red-200 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                          >
                            Excluir
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Categories Card */}
        <aside className="space-y-4 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-5 lg:col-span-3">
          <div>
            <h2 className="font-display text-lg font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
              Categorias
            </h2>
            <p className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
              Organização do catálogo industrial.
            </p>
          </div>

          <form onSubmit={handleCreateCategory} className="flex gap-2">
            <input
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Nova categoria"
              className={inputCls}
            />
            <button
              type="submit"
              className="shrink-0 rounded-md bg-[var(--theme-primary,#241F21)] px-3 py-2 text-xs font-semibold text-white hover:bg-[#2E282A]"
            >
              Criar
            </button>
          </form>

          <ul className="divide-y divide-[var(--theme-outline,#D4D6D9)] text-sm">
            {categories.map((cat) => (
              <li key={cat.id} className="py-2.5">
                {editingCatId === cat.id ? (
                  <div className="space-y-2 rounded border border-[var(--theme-outline,#D4D6D9)] bg-[#F9F9FA] p-2.5">
                    <input
                      value={editingCatName}
                      onChange={(e) => setEditingCatName(e.target.value)}
                      placeholder="Nome da categoria"
                      className="w-full rounded border border-[var(--theme-outline,#D4D6D9)] bg-white px-2 py-1 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        aria-label="Categoria pai"
                        value={editingCatParentId}
                        onChange={(e) => setEditingCatParentId(e.target.value)}
                        className="rounded border border-[var(--theme-outline,#D4D6D9)] bg-white px-2 py-1 text-xs"
                      >
                        <option value="">Sem pai (raiz)</option>
                        {categories
                          .filter((c) => c.id !== cat.id)
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                      </select>
                      <input
                        type="number"
                        min={0}
                        value={editingCatPosition}
                        onChange={(e) => setEditingCatPosition(Number(e.target.value))}
                        placeholder="Ordem"
                        className="rounded border border-[var(--theme-outline,#D4D6D9)] bg-white px-2 py-1 text-xs"
                      />
                    </div>
                    <input
                      value={editingCatDescription}
                      onChange={(e) => setEditingCatDescription(e.target.value)}
                      placeholder="Descrição curta (opcional)"
                      className="w-full rounded border border-[var(--theme-outline,#D4D6D9)] bg-white px-2 py-1 text-xs"
                    />
                    <input
                      value={editingCatSeoTitle}
                      onChange={(e) => setEditingCatSeoTitle(e.target.value)}
                      placeholder="SEO Title (opcional)"
                      className="w-full rounded border border-[var(--theme-outline,#D4D6D9)] bg-white px-2 py-1 text-xs"
                    />
                    <input
                      value={editingCatSeoDesc}
                      onChange={(e) => setEditingCatSeoDesc(e.target.value)}
                      placeholder="SEO Description (opcional)"
                      className="w-full rounded border border-[var(--theme-outline,#D4D6D9)] bg-white px-2 py-1 text-xs"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleUpdateCategory(cat.id)}
                        className="rounded bg-[var(--theme-action,#F58321)] px-2.5 py-1 text-xs font-bold text-[var(--theme-on-action,#241F21)]"
                      >
                        Salvar
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCatId(null)}
                        className="rounded border border-[var(--theme-outline,#D4D6D9)] bg-white px-2 py-1 text-xs"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[var(--theme-on-surface,#241F21)]">
                        {cat.parentId ? "↳ " : ""}
                        {cat.name}
                      </p>
                      <span className="inline-block rounded-full bg-[var(--theme-surface-alt,#F2F3F4)] px-2 py-0.5 text-[11px] font-semibold text-[var(--theme-text-secondary,#5C5C5C)]">
                        {cat._count.products} equipamento(s) · pos {cat.position ?? 0}
                      </span>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setEditingCatName(cat.name);
                          setEditingCatParentId(cat.parentId ?? "");
                          setEditingCatPosition(cat.position ?? 0);
                          setEditingCatDescription(cat.description ?? "");
                          setEditingCatSeoTitle(cat.seoTitle ?? "");
                          setEditingCatSeoDesc(cat.seoDescription ?? "");
                        }}
                        className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2 py-1 text-xs text-[var(--theme-on-surface,#241F21)]"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="rounded border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </aside>
      </div>

      {/* Slide-Over Editor Drawer */}
      {drawerOpen ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? "Editar equipamento" : "Novo equipamento"}
        >
          <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-primary,#241F21)] px-6 py-4 text-white">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-action,#F58321)]">
                  Ficha Técnica do Catálogo
                </p>
                <h2 className="font-display text-2xl font-bold uppercase">
                  {editingId ? `Editar: ${prodName}` : "Novo Equipamento"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded border border-[#3E3739] px-3 py-1.5 text-xs font-semibold text-white hover:border-[var(--theme-action,#F58321)]"
              >
                Fechar ✕
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-5 overflow-y-auto p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                      Nome do Equipamento *
                    </label>
                    <input
                      required
                      value={prodName}
                      onChange={(e) => setProdName(e.target.value)}
                      placeholder="Ex.: Moinho de Martelos MM-500"
                      className={`mt-1 ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                      Slug URL (opcional)
                    </label>
                    <input
                      value={prodSlug}
                      onChange={(e) => setProdSlug(e.target.value)}
                      placeholder="moinho-de-martelos-mm-500"
                      className={`mt-1 font-mono ${inputCls}`}
                    />
                  </div>
                </div>

                {editingId &&
                originalProdStatus === "PUBLISHED" &&
                prodSlug.trim() !== originalProdSlug ? (
                  <label className="flex cursor-pointer items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                    <input
                      type="checkbox"
                      checked={createRedirectOnSlugChange}
                      onChange={(e) => setCreateRedirectOnSlugChange(e.target.checked)}
                    />
                    <span>Criar redirecionamento 301 automático da URL antiga para a nova</span>
                  </label>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                      Categoria
                    </label>
                    <select
                      value={prodCategoryId}
                      onChange={(e) => setProdCategoryId(e.target.value)}
                      className={`mt-1 ${inputCls}`}
                    >
                      <option value="">Sem categoria</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                      Status
                    </label>
                    <select
                      value={prodStatus}
                      onChange={(e) => setProdStatus(e.target.value as "DRAFT" | "PUBLISHED")}
                      className={`mt-1 ${inputCls}`}
                    >
                      <option value="DRAFT">Rascunho</option>
                      <option value="PUBLISHED">Publicado</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                    Resumo Comercial
                  </label>
                  <textarea
                    rows={2}
                    value={prodSummary}
                    onChange={(e) => setProdSummary(e.target.value)}
                    placeholder="Breve descrição exibida nos cards do catálogo..."
                    className={`mt-1 ${inputCls}`}
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                      Descrição Técnica
                    </label>
                    <AiAssistButton
                      taskType="product_description"
                      topic={prodName || "Equipamento industrial"}
                      originalText={prodSummary}
                      confirmedFacts={prodSpecs
                        .filter((s) => s.label && s.value)
                        .map((s) => `${s.label}: ${s.value}${s.unit ? ` ${s.unit}` : ""}`)}
                      label="✨ Sugerir descrição com IA"
                      onApply={(output) => {
                        if (typeof output.summary === "string" && output.summary.trim()) {
                          setProdSummary(output.summary);
                        }
                        if (
                          typeof output.descriptionHtml === "string" &&
                          output.descriptionHtml.trim()
                        ) {
                          setProdDescriptionHtml(output.descriptionHtml);
                        }
                      }}
                    />
                  </div>
                  <RichTextEditor
                    value={prodDescriptionHtml}
                    onChange={setProdDescriptionHtml}
                    placeholder="Detalhes de operação, construção e rendimento..."
                    minHeightClass="min-h-[150px]"
                  />
                </div>

                {/* Product Gallery Images */}
                <div className="space-y-3 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
                      Galeria de Imagens ({prodImages.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setImagePickerOpen(true)}
                      className="rounded bg-[var(--theme-primary,#241F21)] px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      + Adicionar fotos
                    </button>
                  </div>
                  {prodImages.length === 0 ? (
                    <p className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                      Nenhuma imagem vinculada. Adicione fotos pela Biblioteca de Mídia.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {prodImages.map((img, idx) => (
                        <div
                          key={`${img.mediaAssetId}-${idx}`}
                          className={`overflow-hidden rounded border bg-white ${
                            img.isPrimary
                              ? "border-2 border-[var(--theme-action,#F58321)]"
                              : "border-[var(--theme-outline,#D4D6D9)]"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={withTenantApiPath(basePath, `/api/media/${img.mediaAssetId}`)}
                            alt={img.mediaAsset?.altText ?? prodName}
                            className="h-20 w-full object-cover"
                          />
                          <div className="flex items-center justify-between gap-1 p-1.5">
                            <button
                              type="button"
                              onClick={() => setPrimaryImage(idx)}
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                img.isPrimary
                                  ? "bg-[var(--theme-action,#F58321)] text-[var(--theme-on-action,#241F21)]"
                                  : "bg-[var(--theme-surface-alt,#F2F3F4)] text-[var(--theme-text-secondary,#5C5C5C)]"
                              }`}
                            >
                              {img.isPrimary ? "Capa" : "Tornar capa"}
                            </button>
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={() => moveImage(idx, -1)}
                                disabled={idx === 0}
                                className="rounded border border-[var(--theme-outline,#D4D6D9)] px-1 text-[10px] disabled:opacity-40"
                                aria-label="Mover imagem para esquerda"
                              >
                                ←
                              </button>
                              <button
                                type="button"
                                onClick={() => moveImage(idx, 1)}
                                disabled={idx === prodImages.length - 1}
                                className="rounded border border-[var(--theme-outline,#D4D6D9)] px-1 text-[10px] disabled:opacity-40"
                                aria-label="Mover imagem para direita"
                              >
                                →
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setProdImages(prodImages.filter((_, i) => i !== idx))
                                }
                                className="rounded border border-red-200 px-1 text-[10px] text-red-700"
                                aria-label="Remover imagem"
                              >
                                ✕
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Product Technical PDFs */}
                <div className="space-y-2.5 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
                      Fichas Técnicas PDF ({prodDocs.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setDocPickerOpen(true)}
                      className="rounded bg-[var(--theme-primary,#241F21)] px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      + Anexar PDF
                    </button>
                  </div>
                  {prodDocs.length === 0 ? (
                    <p className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                      Nenhum documento PDF anexado.
                    </p>
                  ) : (
                    prodDocs.map((doc, idx) => (
                      <div key={`${doc.mediaAssetId}-${idx}`} className="flex items-center gap-2">
                        <input
                          value={doc.title}
                          onChange={(e) => {
                            const next = [...prodDocs];
                            next[idx] = { ...doc, title: e.target.value };
                            setProdDocs(next);
                          }}
                          placeholder="Título do documento (ex.: Catálogo Técnico MM-500)"
                          className={inputCls}
                        />
                        <a
                          href={withTenantApiPath(basePath, `/api/media/${doc.mediaAssetId}`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 rounded border border-[var(--theme-outline,#D4D6D9)] bg-white px-2.5 py-2 text-xs font-semibold text-[var(--theme-action,#A34C00)]"
                        >
                          PDF ↗
                        </a>
                        <button
                          type="button"
                          onClick={() => setProdDocs(prodDocs.filter((_, i) => i !== idx))}
                          className="shrink-0 rounded border border-red-200 bg-white px-2.5 py-2 text-xs text-red-700"
                        >
                          ✕
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                    Principais Aplicações (separe por ponto e vírgula ou quebra de linha)
                  </label>
                  <textarea
                    rows={3}
                    value={prodApplication}
                    onChange={(e) => setProdApplication(e.target.value)}
                    placeholder="Moagem de milho, soja e cereais; Preparo de rações e nutrição animal"
                    className={`mt-1 ${inputCls}`}
                  />
                </div>

                {/* Highlights Repeater */}
                <div className="space-y-2 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
                      Diferenciais Construtivos ({prodHighlights.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setProdHighlights([...prodHighlights, ""])}
                      className="rounded border border-[var(--theme-action,#F58321)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
                    >
                      + Adicionar diferencial
                    </button>
                  </div>
                  {prodHighlights.map((item, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        value={item}
                        onChange={(e) => {
                          const next = [...prodHighlights];
                          next[idx] = e.target.value;
                          setProdHighlights(next);
                        }}
                        placeholder="Ex.: Rotor balanceado dinamicamente"
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setProdHighlights(prodHighlights.filter((_, i) => i !== idx))
                        }
                        className="rounded border border-red-200 bg-white px-2.5 text-xs text-red-700"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>

                {/* Specifications Repeater */}
                <div className="space-y-2 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
                      Especificações Técnicas ({prodSpecs.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setProdSpecs([...prodSpecs, { label: "", value: "", unit: "" }])
                      }
                      className="rounded border border-[var(--theme-action,#F58321)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
                    >
                      + Adicionar especificação
                    </button>
                  </div>
                  {prodSpecs.map((spec, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2">
                      <input
                        value={spec.label}
                        onChange={(e) => {
                          const next = [...prodSpecs];
                          next[idx] = { ...spec, label: e.target.value };
                          setProdSpecs(next);
                        }}
                        placeholder="Parâmetro (ex: Potência)"
                        className={`col-span-5 ${inputCls}`}
                      />
                      <input
                        value={spec.value}
                        onChange={(e) => {
                          const next = [...prodSpecs];
                          next[idx] = { ...spec, value: e.target.value };
                          setProdSpecs(next);
                        }}
                        placeholder="Valor (ex: 15 a 30)"
                        className={`col-span-4 ${inputCls}`}
                      />
                      <input
                        value={spec.unit ?? ""}
                        onChange={(e) => {
                          const next = [...prodSpecs];
                          next[idx] = { ...spec, unit: e.target.value };
                          setProdSpecs(next);
                        }}
                        placeholder="Unid."
                        className={`col-span-2 ${inputCls}`}
                      />
                      <button
                        type="button"
                        onClick={() => setProdSpecs(prodSpecs.filter((_, i) => i !== idx))}
                        className="col-span-1 rounded border border-red-200 bg-white text-xs text-red-700"
                        aria-label="Remover especificação"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>

                <SeoFieldsPanel
                  value={prodSeo}
                  onChange={setProdSeo}
                  fallbackTitle={prodName}
                  fallbackDescription={prodSummary}
                  previewPath={`/equipamentos/${prodSlug || "novo-equipamento"}`}
                />
              </div>

              <div className="flex items-center justify-between border-t border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-6 py-4">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-4 py-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-md bg-[var(--theme-action,#F58321)] px-6 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--theme-on-action,#241F21)] hover:opacity-90 disabled:opacity-60"
                >
                  {isSaving ? "Salvando..." : "Salvar Equipamento"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <MediaPickerModal
        open={imagePickerOpen}
        onClose={() => setImagePickerOpen(false)}
        mode="multiple"
        acceptType="image"
        selectedIds={prodImages.map((i) => i.mediaAssetId)}
        onSelectAssets={(selected) => {
          setProdImages((prev) => {
            const existingMap = new Map(prev.map((p) => [p.mediaAssetId, p]));
            return selected.map((asset, idx) => ({
              mediaAssetId: asset.id,
              isPrimary: existingMap.get(asset.id)?.isPrimary ?? (prev.length === 0 && idx === 0),
              position: idx,
              mediaAsset: { originalFilename: asset.originalFilename, altText: asset.altText },
            }));
          });
        }}
        title="Selecionar Fotos do Equipamento"
      />

      <MediaPickerModal
        open={docPickerOpen}
        onClose={() => setDocPickerOpen(false)}
        mode="single"
        acceptType="pdf"
        onSelectAssets={(selected) => {
          const pdf = selected[0];
          if (!pdf) return;
          setProdDocs((prev) => [
            ...prev,
            {
              mediaAssetId: pdf.id,
              title: pdf.originalFilename.replace(/\.pdf$/i, ""),
              position: prev.length,
              mediaAsset: { originalFilename: pdf.originalFilename },
            },
          ]);
        }}
        title="Anexar Ficha Técnica (PDF)"
      />
    </div>
  );
}
