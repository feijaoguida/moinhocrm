"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { SeoFieldsPanel, type SeoFieldsValue } from "@/components/admin/seo-fields-panel";
import { adminFetch, extractAdminBasePathFromPathname, withAdminPath } from "@/lib/admin/paths";

export interface PageRow {
  id: string;
  title: string;
  slug: string;
  summary?: string | null;
  status: string;
  templateKey: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
  canonicalUrl?: string | null;
  ogImageUrl?: string | null;
  robotsIndex?: boolean;
  robotsFollow?: boolean;
  scheduledFor?: string | null;
  updatedAt: string;
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  PUBLISHED: { label: "Publicada", cls: "bg-emerald-100 text-emerald-800" },
  SCHEDULED: { label: "Agendada", cls: "bg-sky-100 text-sky-800" },
  DRAFT: { label: "Rascunho", cls: "bg-amber-100 text-amber-800" },
  ARCHIVED: { label: "Arquivada", cls: "bg-zinc-200 text-zinc-700" },
};

export function PagesManager({ initialPages }: { initialPages: PageRow[] }) {
  const router = useRouter();
  const [pages, setPages] = useState<PageRow[]>(initialPages);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "PUBLISHED" | "SCHEDULED" | "DRAFT" | "ARCHIVED"
  >("ALL");
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [summary, setSummary] = useState("");

  // Edit settings & SEO drawer
  const [editingPage, setEditingPage] = useState<PageRow | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [createRedirectOnSlugChange, setCreateRedirectOnSlugChange] = useState(true);
  const [editSummary, setEditSummary] = useState("");
  const [editSeo, setEditSeo] = useState<SeoFieldsValue>({
    seoTitle: "",
    seoDescription: "",
    canonicalUrl: "",
    ogImageUrl: "",
    robotsIndex: true,
    robotsFollow: true,
  });

  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [schedulingPage, setSchedulingPage] = useState<PageRow | null>(null);
  const [scheduleDateTime, setScheduleDateTime] = useState("");
  const basePath = extractAdminBasePathFromPathname(usePathname());

  async function refreshList() {
    const res = await adminFetch("/api/admin/pages");
    if (res.ok) {
      const data = (await res.json()) as { pages: PageRow[] };
      setPages(data.pages);
    }
    router.refresh();
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setMessage(null);
    setIsSubmitting(true);
    try {
      const res = await adminFetch("/api/admin/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug: slug.trim() || undefined,
          summary: summary.trim() || null,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setErrorMessage(body?.error?.message ?? "Erro ao criar página.");
        return;
      }
      setTitle("");
      setSlug("");
      setSummary("");
      setModalOpen(false);
      setMessage("Página criada como rascunho. Clique em Editor Visual para montar os blocos.");
      await refreshList();
    } finally {
      setIsSubmitting(false);
    }
  }

  function openSettingsDrawer(page: PageRow) {
    setEditingPage(page);
    setEditTitle(page.title);
    setEditSlug(page.slug);
    setCreateRedirectOnSlugChange(true);
    setEditSummary(page.summary ?? "");
    setEditSeo({
      seoTitle: page.seoTitle ?? "",
      seoDescription: page.seoDescription ?? "",
      canonicalUrl: page.canonicalUrl ?? "",
      ogImageUrl: page.ogImageUrl ?? "",
      robotsIndex: page.robotsIndex ?? true,
      robotsFollow: page.robotsFollow ?? true,
    });
    setErrorMessage(null);
  }

  async function handleSaveSettings(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingPage) return;
    setErrorMessage(null);
    setMessage(null);
    setIsSubmitting(true);
    try {
      const res = await adminFetch(`/api/admin/pages/${editingPage.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          slug: editSlug.trim() || undefined,
          summary: editSummary.trim() || null,
          seoTitle: editSeo.seoTitle.trim() || null,
          seoDescription: editSeo.seoDescription.trim() || null,
          canonicalUrl: editSeo.canonicalUrl?.trim() || null,
          ogImageUrl: editSeo.ogImageUrl?.trim() || null,
          robotsIndex: editSeo.robotsIndex,
          robotsFollow: editSeo.robotsFollow,
          createRedirectOnSlugChange,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setErrorMessage(body?.error?.message ?? "Erro ao atualizar configurações da página.");
        return;
      }
      setEditingPage(null);
      setMessage("Configurações e SEO da página atualizados!");
      await refreshList();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleStatusChange(
    id: string,
    status: "PUBLISHED" | "DRAFT" | "ARCHIVED" | "SCHEDULED",
    scheduledFor?: string,
  ) {
    setErrorMessage(null);
    setMessage(null);
    const res = await adminFetch(`/api/admin/pages/${id}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, ...(scheduledFor ? { scheduledFor } : {}) }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      setErrorMessage(body?.error?.message ?? "Erro ao alterar status.");
      return;
    }
    setMessage(
      status === "PUBLISHED"
        ? "Página publicada no site."
        : status === "SCHEDULED"
          ? "Publicação da página agendada!"
          : "Status atualizado.",
    );
    await refreshList();
  }

  async function handleConfirmSchedule(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!schedulingPage || !scheduleDateTime) return;
    const iso = new Date(scheduleDateTime).toISOString();
    await handleStatusChange(schedulingPage.id, "SCHEDULED", iso);
    setSchedulingPage(null);
    setScheduleDateTime("");
  }

  async function handleDuplicate(id: string) {
    setErrorMessage(null);
    const res = await adminFetch(`/api/admin/pages/${id}/duplicate`, {
      method: "POST",
    });
    if (!res.ok) {
      setErrorMessage("Não foi possível duplicar a página.");
      return;
    }
    setMessage("Página e seus blocos duplicados com sucesso.");
    await refreshList();
  }

  async function handleDelete(page: PageRow) {
    const actionLabel = page.status === "PUBLISHED" ? "arquivar" : "excluir";
    let warning = "";
    try {
      const usageRes = await adminFetch(`/api/admin/pages/${page.id}/usage`);
      if (usageRes.ok) {
        const { usage } = (await usageRes.json()) as {
          usage?: {
            totalReferences?: number;
            menuItems?: Array<{ label: string; menuKey: string }>;
            incomingRedirects?: Array<{ fromPath: string }>;
          };
        };
        if (usage?.totalReferences && usage.totalReferences > 0) {
          const menus = usage.menuItems?.length ?? 0;
          const redirects = usage.incomingRedirects?.length ?? 0;
          warning = `\n\nATENÇÃO: Esta página está referenciada em ${menus} item(ns) de menu e ${redirects} redirect(s).`;
        }
      }
    } catch {
      // ignore usage lookup error
    }
    if (!window.confirm(`Deseja ${actionLabel} a página "${page.title}"?${warning}`)) {
      return;
    }
    setErrorMessage(null);
    const res = await adminFetch(`/api/admin/pages/${page.id}`, { method: "DELETE" });
    if (!res.ok) {
      setErrorMessage("Não foi possível arquivar/excluir a página.");
      return;
    }
    setMessage(page.status === "PUBLISHED" ? "Página arquivada." : "Página excluída.");
    await refreshList();
  }

  const filteredPages = pages.filter((p) => {
    if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
    if (search.trim()) {
      const term = search.toLowerCase();
      return p.title.toLowerCase().includes(term) || p.slug.toLowerCase().includes(term);
    }
    return true;
  });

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

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "ALL", label: `Todas (${pages.length})` },
              {
                key: "PUBLISHED",
                label: `Publicadas (${pages.filter((p) => p.status === "PUBLISHED").length})`,
              },
              {
                key: "SCHEDULED",
                label: `Agendadas (${pages.filter((p) => p.status === "SCHEDULED").length})`,
              },
              {
                key: "DRAFT",
                label: `Rascunhos (${pages.filter((p) => p.status === "DRAFT").length})`,
              },
              {
                key: "ARCHIVED",
                label: `Arquivadas (${pages.filter((p) => p.status === "ARCHIVED").length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === tab.key
                  ? "bg-[var(--theme-primary,#241F21)] text-white"
                  : "bg-[var(--theme-surface-alt,#F2F3F4)] text-[var(--theme-text-secondary,#5C5C5C)] hover:text-[var(--theme-on-surface,#241F21)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar página ou slug..."
            className="w-56 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-3 py-1.5 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="rounded-md bg-[var(--theme-action,#F58321)] px-4 py-2 text-xs font-bold uppercase tracking-wide text-[var(--theme-on-action,#241F21)] hover:opacity-90"
          >
            + Nova Página
          </button>
        </div>
      </div>

      {/* Pages Table */}
      <div className="overflow-x-auto rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white">
        {filteredPages.length === 0 ? (
          <p className="p-8 text-center text-sm text-[var(--theme-text-secondary,#5C5C5C)]">
            Nenhuma página encontrada neste filtro.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)]">
              <tr>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                  Página
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                  Slug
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
              {filteredPages.map((page) => {
                const badge = STATUS_BADGE[page.status] ?? {
                  label: page.status,
                  cls: "bg-zinc-100 text-zinc-700",
                };
                const publicPath = page.slug === "home" ? "/" : `/${page.slug}`;
                return (
                  <tr key={page.id} className="hover:bg-[var(--theme-surface-alt,#F2F3F4)]/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[var(--theme-on-surface,#241F21)]">
                        {page.title}
                      </p>
                      <p className="text-[11px] text-[var(--theme-text-secondary,#5C5C5C)]">
                        Template: {page.templateKey}
                        {page.robotsIndex === false ? " · noindex" : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                      {publicPath}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          href={withAdminPath(basePath, `/pages/${page.id}`)}
                          className="rounded bg-[var(--theme-action,#F58321)] px-3 py-1 text-xs font-bold text-[var(--theme-on-action,#241F21)] hover:opacity-90"
                        >
                          Editor Visual
                        </Link>
                        <button
                          type="button"
                          onClick={() => openSettingsDrawer(page)}
                          className="rounded bg-[var(--theme-primary,#241F21)] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#2E282A]"
                        >
                          Config & SEO
                        </button>
                        {page.status === "PUBLISHED" ? (
                          <a
                            href={publicPath}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2.5 py-1 text-xs font-medium text-[var(--theme-on-surface,#241F21)] hover:border-[var(--theme-action,#F58321)]"
                          >
                            Abrir ↗
                          </a>
                        ) : null}
                        {page.status !== "PUBLISHED" ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStatusChange(page.id, "PUBLISHED")}
                              className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2.5 py-1 text-xs font-medium text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
                            >
                              Publicar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSchedulingPage(page);
                                setScheduleDateTime("");
                              }}
                              className="rounded border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-800 hover:bg-sky-100"
                            >
                              Agendar
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(page.id, "DRAFT")}
                            className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2.5 py-1 text-xs font-medium text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
                          >
                            Rascunho
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDuplicate(page.id)}
                          className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2.5 py-1 text-xs font-medium text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
                        >
                          Duplicar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(page)}
                          className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          {page.status === "PUBLISHED" ? "Arquivar" : "Excluir"}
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

      {schedulingPage ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Agendar publicação da página"
        >
          <form
            onSubmit={handleConfirmSchedule}
            className="w-full max-w-md space-y-4 overflow-hidden rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-primary,#241F21)] px-5 py-3.5 text-white">
              <h2 className="font-display text-lg font-bold uppercase">Agendar Publicação</h2>
              <button
                type="button"
                onClick={() => setSchedulingPage(null)}
                className="rounded border border-[#3E3739] px-2.5 py-1 text-xs font-semibold text-white"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 px-5 py-2">
              <p className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                Página:{" "}
                <strong className="text-[var(--theme-on-surface,#241F21)]">
                  {schedulingPage.title}
                </strong>
              </p>
              <div>
                <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                  Data e hora de publicação (horário local) *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={scheduleDateTime}
                  onChange={(e) => setScheduleDateTime(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setSchedulingPage(null)}
                className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-4 py-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-md bg-[var(--theme-action,#F58321)] px-4 py-2 text-xs font-bold uppercase text-[var(--theme-on-action,#241F21)]"
              >
                Confirmar agendamento
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Create Page Modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Nova página"
        >
          <form
            onSubmit={handleCreate}
            className="w-full max-w-lg space-y-4 overflow-hidden rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-primary,#241F21)] px-6 py-4 text-white">
              <h2 className="font-display text-xl font-bold uppercase">Nova Página</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded border border-[#3E3739] px-2.5 py-1 text-xs font-semibold text-white"
              >
                ✕
              </button>
            </div>
            <div className="space-y-4 px-6 py-2">
              <div>
                <label
                  htmlFor="page-title"
                  className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]"
                >
                  Título *
                </label>
                <input
                  id="page-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
                  placeholder="Ex.: Engenharia e Assistência Técnica"
                />
              </div>
              <div>
                <label
                  htmlFor="page-slug"
                  className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]"
                >
                  Slug (opcional)
                </label>
                <input
                  id="page-slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 font-mono text-sm text-[var(--theme-on-surface,#241F21)]"
                  placeholder="ex: assistencia-tecnica"
                />
              </div>
              <div>
                <label
                  htmlFor="page-summary"
                  className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]"
                >
                  Resumo (opcional)
                </label>
                <input
                  id="page-summary"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-6 py-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-4 py-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-md bg-[var(--theme-action,#F58321)] px-5 py-2 text-xs font-bold uppercase text-[var(--theme-on-action,#241F21)] disabled:opacity-60"
              >
                {isSubmitting ? "Salvando..." : "Criar Rascunho"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Settings & SEO Drawer */}
      {editingPage ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-label="Configurações e SEO da página"
        >
          <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-primary,#241F21)] px-6 py-4 text-white">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-action,#F58321)]">
                  Configurações & SEO
                </p>
                <h2 className="font-display text-xl font-bold uppercase">{editingPage.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingPage(null)}
                className="rounded border border-[#3E3739] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Fechar ✕
              </button>
            </div>
            <form onSubmit={handleSaveSettings} className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-4 overflow-y-auto p-6">
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                    Título da Página *
                  </label>
                  <input
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                    Slug URL *
                  </label>
                  <input
                    required
                    value={editSlug}
                    onChange={(e) => setEditSlug(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 font-mono text-sm text-[var(--theme-on-surface,#241F21)]"
                  />
                  {editingPage.status === "PUBLISHED" && editSlug.trim() !== editingPage.slug ? (
                    <label className="mt-2 flex cursor-pointer items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                      <input
                        type="checkbox"
                        checked={createRedirectOnSlugChange}
                        onChange={(e) => setCreateRedirectOnSlugChange(e.target.checked)}
                      />
                      <span>Criar redirecionamento 301 automático da URL antiga para a nova</span>
                    </label>
                  ) : null}
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                    Resumo
                  </label>
                  <textarea
                    rows={2}
                    value={editSummary}
                    onChange={(e) => setEditSummary(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
                  />
                </div>
                <SeoFieldsPanel
                  value={editSeo}
                  onChange={setEditSeo}
                  fallbackTitle={editTitle}
                  fallbackDescription={editSummary}
                  previewPath={editSlug === "home" ? "/" : `/${editSlug}`}
                  showCanonical
                  showOgImage
                />
              </div>
              <div className="flex items-center justify-end gap-2 border-t border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-6 py-4">
                <button
                  type="button"
                  onClick={() => setEditingPage(null)}
                  className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-4 py-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-md bg-[var(--theme-action,#F58321)] px-5 py-2 text-xs font-bold uppercase text-[var(--theme-on-action,#241F21)] disabled:opacity-60"
                >
                  {isSubmitting ? "Salvando..." : "Salvar Configurações"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
