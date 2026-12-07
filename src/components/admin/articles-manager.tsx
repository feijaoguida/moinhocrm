"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AiAssistButton } from "@/components/admin/ai-assist-button";
import { MediaPickerModal } from "@/components/admin/media-picker";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { SeoFieldsPanel, type SeoFieldsValue } from "@/components/admin/seo-fields-panel";
import { adminFetch, extractAdminBasePathFromPathname, withTenantApiPath } from "@/lib/admin/paths";

export interface ArticleCategoryRow {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  _count: { articles: number };
}

export interface ArticleRow {
  id: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  bodySanitized?: string;
  categoryId?: string | null;
  coverImageId?: string | null;
  status: string;
  scheduledFor?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  robotsIndex?: boolean;
  robotsFollow?: boolean;
  category?: { id: string; name: string; slug: string } | null;
}

function toDateTimeLocalInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ArticlesManager({
  initialArticles,
  initialCategories = [],
}: {
  initialArticles: ArticleRow[];
  initialCategories?: ArticleCategoryRow[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const basePath = extractAdminBasePathFromPathname(pathname);
  const [articles, setArticles] = useState<ArticleRow[]>(initialArticles);
  const [categories, setCategories] = useState<ArticleCategoryRow[]>(initialCategories);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PUBLISHED" | "DRAFT">("ALL");
  const [categoryFilter, setCategoryFilter] = useState("");

  const [newCatName, setNewCatName] = useState("");
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState("");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [originalSlug, setOriginalSlug] = useState<string>("");
  const [originalStatus, setOriginalStatus] = useState<string>("DRAFT");
  const [createRedirectOnSlugChange, setCreateRedirectOnSlugChange] = useState(true);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [bodyHtml, setBodyHtml] = useState("<p></p>");
  const [categoryId, setCategoryId] = useState("");
  const [coverImageId, setCoverImageId] = useState<string | null>(null);
  const [articleStatus, setArticleStatus] = useState<"DRAFT" | "SCHEDULED" | "PUBLISHED">("DRAFT");
  const [scheduledFor, setScheduledFor] = useState("");
  const [seo, setSeo] = useState<SeoFieldsValue>({
    seoTitle: "",
    seoDescription: "",
    robotsIndex: true,
    robotsFollow: true,
  });
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);

  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function refreshAll() {
    const [artRes, catRes] = await Promise.all([
      adminFetch("/api/admin/articles"),
      adminFetch("/api/admin/article-categories"),
    ]);
    if (artRes.ok) {
      const data = (await artRes.json()) as { articles: ArticleRow[] };
      setArticles(data.articles);
    }
    if (catRes.ok) {
      const data = (await catRes.json()) as { categories: ArticleCategoryRow[] };
      setCategories(data.categories);
    }
    router.refresh();
  }

  function openCreateDrawer() {
    setEditingId(null);
    setOriginalSlug("");
    setOriginalStatus("DRAFT");
    setCreateRedirectOnSlugChange(true);
    setTitle("");
    setSlug("");
    setExcerpt("");
    setBodyHtml("<p></p>");
    setCategoryId("");
    setCoverImageId(null);
    setArticleStatus("DRAFT");
    setScheduledFor("");
    setSeo({ seoTitle: "", seoDescription: "", robotsIndex: true, robotsFollow: true });
    setErrorMessage(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(article: ArticleRow) {
    setEditingId(article.id);
    setOriginalSlug(article.slug);
    setOriginalStatus(article.status);
    setCreateRedirectOnSlugChange(true);
    setTitle(article.title);
    setSlug(article.slug);
    setExcerpt(article.excerpt ?? "");
    setBodyHtml(article.bodySanitized || "<p></p>");
    setCategoryId(article.categoryId ?? article.category?.id ?? "");
    setCoverImageId(article.coverImageId ?? null);
    setArticleStatus(
      article.status === "PUBLISHED"
        ? "PUBLISHED"
        : article.status === "SCHEDULED"
          ? "SCHEDULED"
          : "DRAFT",
    );
    setScheduledFor(toDateTimeLocalInput(article.scheduledFor));
    setSeo({
      seoTitle: article.seoTitle ?? "",
      seoDescription: article.seoDescription ?? "",
      robotsIndex: article.robotsIndex ?? true,
      robotsFollow: article.robotsFollow ?? true,
    });
    setErrorMessage(null);
    setDrawerOpen(true);
  }

  async function handleSaveArticle(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setMessage(null);
    setIsSubmitting(true);
    try {
      const payload = {
        title,
        slug: slug.trim() || undefined,
        excerpt: excerpt.trim() || null,
        bodyHtml,
        categoryId: categoryId || null,
        coverImageId,
        status: articleStatus,
        ...(articleStatus === "SCHEDULED" && scheduledFor
          ? { scheduledFor: new Date(scheduledFor).toISOString() }
          : {}),
        seoTitle: seo.seoTitle.trim() || null,
        seoDescription: seo.seoDescription.trim() || null,
        robotsIndex: seo.robotsIndex,
        robotsFollow: seo.robotsFollow,
        ...(editingId ? { createRedirectOnSlugChange } : {}),
      };
      const url = editingId ? `/api/admin/articles/${editingId}` : "/api/admin/articles";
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
        setErrorMessage(body?.error?.message ?? "Erro ao salvar artigo.");
        return;
      }

      setDrawerOpen(false);
      setMessage(editingId ? "Artigo atualizado com sucesso!" : "Artigo criado com sucesso!");
      await refreshAll();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleToggleStatus(article: ArticleRow) {
    const nextStatus = article.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await adminFetch(`/api/admin/articles/${article.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setMessage(nextStatus === "PUBLISHED" ? "Artigo publicado." : "Movido para rascunho.");
      await refreshAll();
    }
  }

  async function handleDeleteArticle(article: ArticleRow) {
    if (!window.confirm(`Deseja excluir o artigo "${article.title}"?`)) {
      return;
    }
    setErrorMessage(null);
    const res = await adminFetch(`/api/admin/articles/${article.id}`, { method: "DELETE" });
    if (!res.ok) {
      setErrorMessage("Erro ao excluir artigo.");
      return;
    }
    setMessage("Artigo excluído.");
    await refreshAll();
  }

  async function handleCreateCategory(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    const res = await adminFetch("/api/admin/article-categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCatName }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      setErrorMessage(body?.error?.message ?? "Erro ao criar categoria.");
      return;
    }
    setNewCatName("");
    setMessage("Categoria editorial criada.");
    await refreshAll();
  }

  async function handleUpdateCategory(id: string) {
    if (!editingCatName.trim()) return;
    setErrorMessage(null);
    const res = await adminFetch(`/api/admin/article-categories/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editingCatName.trim() }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      setErrorMessage(body?.error?.message ?? "Erro ao atualizar categoria.");
      return;
    }
    setEditingCatId(null);
    setMessage("Categoria editorial atualizada.");
    await refreshAll();
  }

  async function handleDeleteCategory(id: string) {
    setErrorMessage(null);
    const res = await adminFetch(`/api/admin/article-categories/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      setErrorMessage(body?.error?.message ?? "Não foi possível excluir categoria.");
      return;
    }
    setMessage("Categoria editorial removida.");
    await refreshAll();
  }

  const filtered = articles.filter((a) => {
    if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
    if (categoryFilter && (a.categoryId ?? a.category?.id ?? "") !== categoryFilter) return false;
    if (search.trim()) {
      const term = search.toLowerCase();
      return a.title.toLowerCase().includes(term) || a.slug.toLowerCase().includes(term);
    }
    return true;
  });

  const inputCls =
    "mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none focus:ring-1 focus:ring-[var(--theme-action,#F58321)]";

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

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "ALL", label: `Todos (${articles.length})` },
              {
                key: "PUBLISHED",
                label: `Publicados (${articles.filter((a) => a.status === "PUBLISHED").length})`,
              },
              {
                key: "DRAFT",
                label: `Rascunhos (${articles.filter((a) => a.status !== "PUBLISHED").length})`,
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
            placeholder="Buscar artigo..."
            className="w-48 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-3 py-1.5 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:bg-white focus:outline-none"
          />
          <select
            aria-label="Filtrar por categoria editorial"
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
            + Novo Artigo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="overflow-x-auto rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white lg:col-span-9">
          {filtered.length === 0 ? (
            <p className="p-8 text-center text-sm text-[var(--theme-text-secondary,#5C5C5C)]">
              Nenhum artigo encontrado neste filtro.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)]">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                    Artigo
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                    Categoria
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
                {filtered.map((article) => {
                  const isPublished = article.status === "PUBLISHED";
                  return (
                    <tr key={article.id} className="hover:bg-[var(--theme-surface-alt,#F2F3F4)]/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[var(--theme-on-surface,#241F21)]">
                          {article.title}
                        </p>
                        <p className="font-mono text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                          /conteudos/{article.slug}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {article.category ? (
                          <span className="rounded bg-[var(--theme-surface-alt,#F2F3F4)] px-2 py-0.5 text-xs font-medium text-[var(--theme-on-surface,#241F21)]">
                            {article.category.name}
                          </span>
                        ) : (
                          <span className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                            —
                          </span>
                        )}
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
                            onClick={() => openEditDrawer(article)}
                            className="rounded bg-[var(--theme-primary,#241F21)] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#2E282A]"
                          >
                            Editar
                          </button>
                          {isPublished ? (
                            <a
                              href={`/conteudos/${article.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2.5 py-1 text-xs font-medium text-[var(--theme-on-surface,#241F21)] hover:border-[var(--theme-action,#F58321)]"
                            >
                              Ver ↗
                            </a>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(article)}
                            className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2.5 py-1 text-xs font-medium text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
                          >
                            {isPublished ? "Rascunho" : "Publicar"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteArticle(article)}
                            className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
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

        {/* Editorial Categories Sidebar */}
        <aside className="space-y-4 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-5 lg:col-span-3">
          <div>
            <h2 className="font-display text-lg font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
              Categorias
            </h2>
            <p className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
              Organização editorial do blog.
            </p>
          </div>
          <form onSubmit={handleCreateCategory} className="flex gap-2">
            <input
              required
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Nova categoria"
              className="w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-1.5 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-md bg-[var(--theme-primary,#241F21)] px-3 py-1.5 text-xs font-semibold text-white"
            >
              Criar
            </button>
          </form>
          <ul className="divide-y divide-[var(--theme-outline,#D4D6D9)] text-sm">
            {categories.map((cat) => (
              <li key={cat.id} className="space-y-1.5 py-2.5">
                {editingCatId === cat.id ? (
                  <div className="flex gap-1.5">
                    <input
                      value={editingCatName}
                      onChange={(e) => setEditingCatName(e.target.value)}
                      className="w-full rounded border border-[var(--theme-outline,#D4D6D9)] px-2 py-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleUpdateCategory(cat.id)}
                      className="rounded bg-[var(--theme-action,#F58321)] px-2 py-1 text-xs font-bold text-[var(--theme-on-action,#241F21)]"
                    >
                      OK
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCatId(null)}
                      className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2 py-1 text-xs"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[var(--theme-on-surface,#241F21)]">
                        {cat.name}
                      </p>
                      <span className="text-[11px] text-[var(--theme-text-secondary,#5C5C5C)]">
                        {cat._count.articles} artigo(s)
                      </span>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setEditingCatName(cat.name);
                        }}
                        className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2 py-1 text-xs text-[var(--theme-on-surface,#241F21)]"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="rounded border border-red-200 px-2 py-1 text-xs text-red-700"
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

      {/* Article Editor Drawer */}
      {drawerOpen ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? "Editar artigo técnico" : "Novo artigo técnico"}
        >
          <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-primary,#241F21)] px-6 py-4 text-white">
              <h2 className="font-display text-2xl font-bold uppercase">
                {editingId ? "Editar Artigo Técnico" : "Novo Artigo Técnico"}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded border border-[#3E3739] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Fechar ✕
              </button>
            </div>
            <form onSubmit={handleSaveArticle} className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-5 overflow-y-auto p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="article-title"
                      className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]"
                    >
                      Título *
                    </label>
                    <input
                      id="article-title"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Ex.: Dimensionamento de peneiras para moagem..."
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="article-slug"
                      className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]"
                    >
                      Slug URL (opcional)
                    </label>
                    <input
                      id="article-slug"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="dimensionamento-de-peneiras"
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>

                {editingId && originalStatus === "PUBLISHED" && slug.trim() !== originalSlug ? (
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
                      Categoria Editorial
                    </label>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className={inputCls}
                    >
                      <option value="">Sem categoria</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                      Status
                    </label>
                    <select
                      value={articleStatus}
                      onChange={(e) =>
                        setArticleStatus(e.target.value as "DRAFT" | "SCHEDULED" | "PUBLISHED")
                      }
                      className={inputCls}
                    >
                      <option value="DRAFT">Rascunho</option>
                      <option value="SCHEDULED">Agendado</option>
                      <option value="PUBLISHED">Publicado</option>
                    </select>
                  </div>
                </div>

                {articleStatus === "SCHEDULED" ? (
                  <div>
                    <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                      Data e hora de publicação agendada *
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={scheduledFor}
                      onChange={(e) => setScheduledFor(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                ) : null}

                {/* Cover Image */}
                <div className="space-y-2 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
                      Imagem de Capa
                    </span>
                    <div className="flex gap-2">
                      {coverImageId ? (
                        <button
                          type="button"
                          onClick={() => setCoverImageId(null)}
                          className="text-xs font-semibold text-red-700 hover:underline"
                        >
                          Remover
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => setCoverPickerOpen(true)}
                        className="rounded bg-[var(--theme-primary,#241F21)] px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        Escolher da Biblioteca
                      </button>
                    </div>
                  </div>
                  {coverImageId ? (
                    <div className="overflow-hidden rounded border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-primary,#241F21)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={withTenantApiPath(basePath, `/api/media/${coverImageId}`)}
                        alt={title || "Capa do artigo"}
                        className="h-36 w-full object-cover"
                      />
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                      Nenhuma imagem de capa selecionada.
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="article-excerpt"
                    className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]"
                  >
                    Resumo / Chamada
                  </label>
                  <textarea
                    id="article-excerpt"
                    rows={2}
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                      Conteúdo do Artigo *
                    </label>
                    <AiAssistButton
                      taskType="article_outline"
                      topic={title || "Artigo técnico industrial"}
                      originalText={excerpt}
                      label="✨ Sugerir pauta com IA"
                      onApply={(output) => {
                        if (typeof output.excerpt === "string" && output.excerpt.trim()) {
                          setExcerpt(output.excerpt);
                        }
                        if (typeof output.bodyHtml === "string" && output.bodyHtml.trim()) {
                          setBodyHtml(output.bodyHtml);
                        } else if (Array.isArray(output.sections)) {
                          const html = (output.sections as string[])
                            .map((sec) => `<h2>${sec}</h2><p></p>`)
                            .join("");
                          if (html) setBodyHtml(html);
                        }
                      }}
                    />
                  </div>
                  <RichTextEditor
                    value={bodyHtml}
                    onChange={setBodyHtml}
                    placeholder="Escreva o artigo técnico..."
                    minHeightClass="min-h-[220px]"
                  />
                </div>

                <SeoFieldsPanel
                  value={seo}
                  onChange={setSeo}
                  fallbackTitle={title}
                  fallbackDescription={excerpt}
                  previewPath={`/conteudos/${slug || "novo-artigo"}`}
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-6 py-4">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-4 py-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-md bg-[var(--theme-action,#F58321)] px-5 py-2 text-xs font-bold uppercase text-[var(--theme-on-action,#241F21)] disabled:opacity-60"
                >
                  {isSubmitting ? "Salvando..." : editingId ? "Salvar Alterações" : "Criar Artigo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <MediaPickerModal
        open={coverPickerOpen}
        onClose={() => setCoverPickerOpen(false)}
        mode="single"
        acceptType="image"
        selectedIds={coverImageId ? [coverImageId] : []}
        onSelectAssets={(selected) => {
          if (selected[0]) setCoverImageId(selected[0].id);
        }}
      />
    </div>
  );
}
