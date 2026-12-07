"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  getSectionSummary,
  renderSectionMiniPreview,
  SectionVisualForm,
} from "@/components/admin/section-visual-form";
import { SeoFieldsPanel, type SeoFieldsValue } from "@/components/admin/seo-fields-panel";
import { adminFetch, extractAdminBasePathFromPathname, withAdminPath } from "@/lib/admin/paths";
import {
  PAGE_TEMPLATE_OPTIONS,
  SECTION_METADATA,
  SECTION_TYPES,
  type SectionType,
} from "@/modules/page-builder/metadata";

export interface SectionRow {
  id: string;
  type: string;
  schemaVersion: number;
  position: number;
  variant: string;
  isVisible: boolean;
  data: unknown;
}

const SECTION_INSERTER_DESCRIPTIONS: Record<
  SectionType,
  { category: "Estrutura" | "Catálogo" | "Prova & Mídia"; desc: string }
> = {
  hero: { category: "Estrutura", desc: "Capa de destaque com imagem de fundo, título e CTAs." },
  image_text: {
    category: "Estrutura",
    desc: "Bloco em duas colunas com foto e texto explicativo.",
  },
  rich_text: { category: "Estrutura", desc: "Texto editorial corrido ou conteúdo formatado." },
  features_grid: {
    category: "Estrutura",
    desc: "Grade de cards para diferenciais, valores ou soluções.",
  },
  process_steps: {
    category: "Estrutura",
    desc: "Etapas numeradas de operação ou fluxo produtivo.",
  },
  cta: { category: "Estrutura", desc: "Faixa de conversão para orçamento ou contato rápido." },
  products_grid: {
    category: "Catálogo",
    desc: "Chamada conectada ao catálogo de equipamentos.",
  },
  categories_grid: { category: "Catálogo", desc: "Visão geral das categorias industriais." },
  project_cases: { category: "Catálogo", desc: "Instalações realizadas e cases por segmento." },
  metrics: { category: "Prova & Mídia", desc: "Indicadores numéricos de capacidade e trajetória." },
  gallery: { category: "Prova & Mídia", desc: "Grade de fotos de máquinas e fábrica." },
  video: { category: "Prova & Mídia", desc: "Destaque com link para vídeo demonstrativo." },
  faq: { category: "Prova & Mídia", desc: "Perguntas e respostas técnicas expansíveis." },
  client_logos: { category: "Prova & Mídia", desc: "Logotipos de parceiros ou certificações." },
  articles_grid: {
    category: "Catálogo",
    desc: "Listagem dinâmica dos últimos artigos técnicos publicados.",
  },
  segments_showcase: {
    category: "Estrutura",
    desc: "Grade ou abas interativas para apresentar segmentos de atendimento.",
  },
  quote_form: {
    category: "Estrutura",
    desc: "Seção completa de orçamento integrada ao funil de leads e WhatsApp.",
  },
};

function toRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export interface PageMetaProps {
  title: string;
  slug: string;
  summary: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalUrl: string | null;
  ogImageUrl: string | null;
  robotsIndex: boolean;
  robotsFollow: boolean;
}

export interface PageRevisionSummary {
  id: string;
  version: number;
  title: string;
  slug: string;
  status: string;
  createdAt: string;
  createdByUser: { id: string; name: string; email: string } | null;
}

interface EditorSnapshot {
  variant: string;
  isVisible: boolean;
  data: Record<string, unknown>;
}

export function PageBuilderEditor({
  pageId,
  pageTitle,
  pageStatus = "DRAFT",
  initialHasUnpublishedChanges = false,
  canPublish = false,
  canEditRawJson = false,
  pageMeta,
  initialTemplateKey,
  initialSections,
}: {
  pageId: string;
  pageTitle: string;
  pageStatus?: string;
  initialHasUnpublishedChanges?: boolean;
  canPublish?: boolean;
  canEditRawJson?: boolean;
  pageMeta?: PageMetaProps;
  initialTemplateKey: string;
  initialSections: SectionRow[];
}) {
  const router = useRouter();
  const [sections, setSections] = useState<SectionRow[]>(initialSections);
  const [currentStatus, setCurrentStatus] = useState(pageStatus);
  const [hasUnpublishedChanges, setHasUnpublishedChanges] = useState(initialHasUnpublishedChanges);
  const [templateKey, setTemplateKey] = useState(initialTemplateKey || "default");
  const [inserterOpen, setInserterOpen] = useState(false);
  const [seoDrawerOpen, setSeoDrawerOpen] = useState(false);
  const [revisionsOpen, setRevisionsOpen] = useState(false);
  const [revisions, setRevisions] = useState<PageRevisionSummary[]>([]);
  const [loadingRevisions, setLoadingRevisions] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [metaTitle, setMetaTitle] = useState(pageMeta?.title ?? pageTitle);
  const [metaSlug, setMetaSlug] = useState(pageMeta?.slug ?? "");
  const [createRedirectOnSlugChange, setCreateRedirectOnSlugChange] = useState(true);
  const [metaSummary, setMetaSummary] = useState(pageMeta?.summary ?? "");
  const [metaSeo, setMetaSeo] = useState<SeoFieldsValue>({
    seoTitle: pageMeta?.seoTitle ?? "",
    seoDescription: pageMeta?.seoDescription ?? "",
    canonicalUrl: pageMeta?.canonicalUrl ?? "",
    ogImageUrl: pageMeta?.ogImageUrl ?? "",
    robotsIndex: pageMeta?.robotsIndex ?? true,
    robotsFollow: pageMeta?.robotsFollow ?? true,
  });

  const [editingId, setEditingId] = useState<string | null>(initialSections[0]?.id ?? null);
  const [editVariant, setEditVariant] = useState(initialSections[0]?.variant ?? "default");
  const [editVisible, setEditVisible] = useState(initialSections[0]?.isVisible ?? true);
  const [editData, setEditData] = useState<Record<string, unknown>>(
    toRecord(initialSections[0]?.data),
  );
  const [editJson, setEditJson] = useState(
    initialSections[0] ? JSON.stringify(initialSections[0].data, null, 2) : "{}",
  );
  const [editorMode, setEditorMode] = useState<"visual" | "json">("visual");
  const [history, setHistory] = useState<EditorSnapshot[]>(() =>
    initialSections[0]
      ? [
          {
            variant: initialSections[0].variant,
            isVisible: initialSections[0].isVisible,
            data: toRecord(initialSections[0].data),
          },
        ]
      : [],
  );
  const [historyIndex, setHistoryIndex] = useState(0);

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeSection = sections.find((s) => s.id === editingId) ?? null;

  const isDirty = activeSection
    ? editVariant !== activeSection.variant ||
      editVisible !== activeSection.isVisible ||
      editJson !== JSON.stringify(activeSection.data, null, 2)
    : false;

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  function pushSnapshot(next: EditorSnapshot) {
    setHistory((prev) => {
      const sliced = prev.slice(0, historyIndex + 1);
      const updated = [...sliced, next].slice(-30);
      setHistoryIndex(updated.length - 1);
      return updated;
    });
  }

  function applySnapshot(snapshot: EditorSnapshot) {
    setEditVariant(snapshot.variant);
    setEditVisible(snapshot.isVisible);
    setEditData(snapshot.data);
    setEditJson(JSON.stringify(snapshot.data, null, 2));
  }

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  function handleUndo() {
    if (!canUndo) return;
    const nextIdx = historyIndex - 1;
    setHistoryIndex(nextIdx);
    applySnapshot(history[nextIdx]);
  }

  function handleRedo() {
    if (!canRedo) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    applySnapshot(history[nextIdx]);
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!activeSection) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) {
          if (historyIndex < history.length - 1) {
            const nextIdx = historyIndex + 1;
            setHistoryIndex(nextIdx);
            applySnapshot(history[nextIdx]);
          }
        } else if (historyIndex > 0) {
          const nextIdx = historyIndex - 1;
          setHistoryIndex(nextIdx);
          applySnapshot(history[nextIdx]);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeSection, history, historyIndex]);

  function selectSection(section: SectionRow, skipDirtyCheck = false) {
    if (
      !skipDirtyCheck &&
      isDirty &&
      editingId !== section.id &&
      !window.confirm("Existem alterações não salvas neste bloco. Deseja descartá-las?")
    ) {
      return;
    }
    const nextData = toRecord(section.data);
    setEditingId(section.id);
    setEditVariant(section.variant);
    setEditVisible(section.isVisible);
    setEditData(nextData);
    setEditJson(JSON.stringify(section.data, null, 2));
    setHistory([{ variant: section.variant, isVisible: section.isVisible, data: nextData }]);
    setHistoryIndex(0);
    setErrorMessage(null);
    setMessage(null);
  }

  function handleVisualDataChange(next: Record<string, unknown>) {
    setEditData(next);
    setEditJson(JSON.stringify(next, null, 2));
    pushSnapshot({ variant: editVariant, isVisible: editVisible, data: next });
  }

  function handleVariantChange(nextVariant: string) {
    setEditVariant(nextVariant);
    pushSnapshot({ variant: nextVariant, isVisible: editVisible, data: editData });
  }

  function handleVisibleChange(nextVisible: boolean) {
    setEditVisible(nextVisible);
    pushSnapshot({ variant: editVariant, isVisible: nextVisible, data: editData });
  }

  function markDraftDirtyIfPublished() {
    if (currentStatus === "PUBLISHED") {
      setHasUnpublishedChanges(true);
    }
  }

  async function openRevisionsDrawer() {
    setRevisionsOpen(true);
    setLoadingRevisions(true);
    try {
      const res = await adminFetch(`/api/admin/pages/${pageId}/revisions`);
      if (res.ok) {
        const body = (await res.json()) as { revisions: PageRevisionSummary[] };
        setRevisions(body.revisions);
      }
    } finally {
      setLoadingRevisions(false);
    }
  }

  async function handlePublishDraft() {
    setErrorMessage(null);
    setMessage(null);
    setIsPublishing(true);
    try {
      const res = await adminFetch(`/api/admin/pages/${pageId}/publish`, { method: "POST" });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setErrorMessage(body?.error?.message ?? "Erro ao publicar alterações.");
        return;
      }
      setCurrentStatus("PUBLISHED");
      setHasUnpublishedChanges(false);
      setMessage("Alterações publicadas no site público!");
      router.refresh();
    } finally {
      setIsPublishing(false);
    }
  }

  async function handleRestoreRevision(revisionId: string, version: number) {
    if (
      !window.confirm(
        `Restaurar a versão v${version} para o rascunho atual? Você poderá revisar antes de publicar.`,
      )
    ) {
      return;
    }
    setErrorMessage(null);
    setMessage(null);
    const res = await adminFetch(`/api/admin/pages/${pageId}/revisions/${revisionId}/restore`, {
      method: "POST",
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      setErrorMessage(body?.error?.message ?? "Erro ao restaurar versão.");
      return;
    }
    setRevisionsOpen(false);
    markDraftDirtyIfPublished();
    setMessage(
      `Versão v${version} restaurada no rascunho. Clique em "Publicar alterações" para aplicar ao site.`,
    );
    await reloadSections();
  }

  function handleSwitchMode(mode: "visual" | "json") {
    if (mode === "visual" && editorMode === "json") {
      try {
        const parsed = JSON.parse(editJson);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          setEditData(parsed as Record<string, unknown>);
        }
      } catch {
        setErrorMessage("Corrija o JSON antes de alternar para o Modo Visual.");
        return;
      }
    }
    setErrorMessage(null);
    setEditorMode(mode);
  }

  async function reloadSections(preferredSelectId?: string) {
    const res = await adminFetch(`/api/admin/pages/${pageId}/sections`);
    if (res.ok) {
      const body = (await res.json()) as { sections: SectionRow[] };
      setSections(body.sections);
      const targetId = preferredSelectId ?? editingId;
      const matched = body.sections.find((s) => s.id === targetId);
      if (matched) {
        setEditVariant(matched.variant);
        setEditVisible(matched.isVisible);
        setEditData(toRecord(matched.data));
        setEditJson(JSON.stringify(matched.data, null, 2));
      } else if (body.sections.length > 0 && !targetId) {
        selectSection(body.sections[0]);
      }
    }
    router.refresh();
  }

  async function handleAddSection(type: SectionType) {
    setErrorMessage(null);
    setMessage(null);
    const res = await adminFetch(`/api/admin/pages/${pageId}/sections`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      setErrorMessage(body?.error?.message ?? "Erro ao adicionar bloco.");
      return;
    }
    const created = (await res.json().catch(() => null)) as { section?: SectionRow } | null;
    setInserterOpen(false);
    markDraftDirtyIfPublished();
    setMessage(`Bloco "${SECTION_METADATA[type].label}" adicionado.`);
    await reloadSections(created?.section?.id);
    if (created?.section) {
      selectSection(created.section, true);
    }
  }

  async function handleSaveEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingId) return;

    setErrorMessage(null);
    setMessage(null);
    setIsSaving(true);

    try {
      let parsedData: unknown = editData;
      if (editorMode === "json") {
        try {
          parsedData = JSON.parse(editJson);
        } catch {
          setErrorMessage("JSON inválido nos dados da seção.");
          return;
        }
      }

      const res = await adminFetch(`/api/admin/pages/${pageId}/sections/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variant: editVariant,
          isVisible: editVisible,
          data: parsedData,
        }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setErrorMessage(body?.error?.message ?? "Erro ao atualizar seção.");
        return;
      }

      markDraftDirtyIfPublished();
      setMessage("Alterações salvas no rascunho!");
      await reloadSections(editingId);
    } finally {
      setIsSaving(false);
    }
  }

  async function persistOrder(reordered: SectionRow[]) {
    setSections(reordered);
    const res = await adminFetch(`/api/admin/pages/${pageId}/sections/reorder`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedSectionIds: reordered.map((s) => s.id) }),
    });
    if (res.ok) {
      markDraftDirtyIfPublished();
      setMessage("Ordem das seções atualizada.");
      await reloadSections();
    } else {
      setErrorMessage("Não foi possível reordenar as seções.");
      await reloadSections();
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sections.length) return;
    const reordered = [...sections];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    await persistOrder(reordered);
  }

  async function handleDropOnSection(targetId: string) {
    if (!draggingId || draggingId === targetId) {
      setDraggingId(null);
      setDragOverId(null);
      return;
    }

    const fromIndex = sections.findIndex((s) => s.id === draggingId);
    const toIndex = sections.findIndex((s) => s.id === targetId);
    setDraggingId(null);
    setDragOverId(null);

    if (fromIndex === -1 || toIndex === -1) return;

    const reordered = [...sections];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    await persistOrder(reordered);
  }

  async function handleToggleVisibility(section: SectionRow) {
    const nextVisible = !section.isVisible;
    const res = await adminFetch(`/api/admin/pages/${pageId}/sections/${section.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isVisible: nextVisible }),
    });
    if (res.ok) {
      if (editingId === section.id) {
        setEditVisible(nextVisible);
      }
      markDraftDirtyIfPublished();
      setMessage(nextVisible ? "Bloco exibido na página." : "Bloco ocultado da página.");
      await reloadSections();
    }
  }

  async function handleDuplicate(sectionId: string) {
    const res = await adminFetch(`/api/admin/pages/${pageId}/sections/${sectionId}/duplicate`, {
      method: "POST",
    });
    if (res.ok) {
      markDraftDirtyIfPublished();
      setMessage("Bloco duplicado.");
      await reloadSections();
    }
  }

  async function handleDelete(sectionId: string) {
    if (!window.confirm("Tem certeza que deseja excluir este bloco da página?")) {
      return;
    }
    const res = await adminFetch(`/api/admin/pages/${pageId}/sections/${sectionId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      if (editingId === sectionId) {
        setEditingId(null);
      }
      markDraftDirtyIfPublished();
      setMessage("Bloco removido.");
      await reloadSections();
    }
  }

  async function handleApplyTemplate() {
    if (!window.confirm("Aplicar este template substituirá as seções atuais. Deseja continuar?")) {
      return;
    }
    setErrorMessage(null);
    setMessage(null);
    const res = await adminFetch(`/api/admin/pages/${pageId}/template`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ templateKey }),
    });
    if (!res.ok) {
      setErrorMessage("Erro ao aplicar template.");
      return;
    }
    setEditingId(null);
    markDraftDirtyIfPublished();
    setMessage("Template aplicado com sucesso.");
    await reloadSections();
  }

  async function handlePreview() {
    setErrorMessage(null);
    const res = await adminFetch(`/api/admin/pages/${pageId}/preview-token`, {
      method: "POST",
    });
    if (!res.ok) {
      setErrorMessage("Não foi possível gerar link de pré-visualização.");
      return;
    }
    const body = (await res.json()) as { previewUrl: string };
    window.open(body.previewUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="space-y-6">
      {/* Studio Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-4 shadow-2xs">
        <div className="space-y-0.5">
          <Link
            href={withAdminPath(extractAdminBasePathFromPathname(usePathname()), "/pages")}
            className="text-xs font-semibold text-[var(--theme-action,#A34C00)] hover:underline"
          >
            ← Voltar para Páginas
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-display text-xl font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
              {pageTitle}
            </p>
            {hasUnpublishedChanges ? (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                Alterações não publicadas
              </span>
            ) : currentStatus === "PUBLISHED" ? (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                Publicado
              </span>
            ) : (
              <span className="rounded-full bg-zinc-200 px-2.5 py-0.5 text-[11px] font-bold text-zinc-700">
                {currentStatus}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-1">
            <select
              aria-label="Template controlado"
              value={templateKey}
              onChange={(e) => setTemplateKey(e.target.value)}
              className="rounded bg-transparent px-2 py-1 text-xs font-medium text-[var(--theme-on-surface,#241F21)] focus:outline-none"
            >
              {PAGE_TEMPLATE_OPTIONS.map((tpl) => (
                <option key={tpl.key} value={tpl.key}>
                  Template: {tpl.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleApplyTemplate}
              className="rounded bg-white px-2.5 py-1 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] shadow-2xs hover:bg-[#E5E7EB]"
            >
              Aplicar
            </button>
          </div>

          <button
            type="button"
            onClick={() => setInserterOpen(true)}
            className="rounded-md bg-[var(--theme-action,#F58321)] px-3.5 py-2 text-xs font-bold uppercase tracking-wide text-[var(--theme-on-action,#241F21)] transition-opacity hover:opacity-90"
          >
            + Bloco
          </button>

          <button
            type="button"
            onClick={() => setSeoDrawerOpen(true)}
            className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] transition-colors hover:border-[var(--theme-action,#F58321)]"
          >
            Config & SEO
          </button>

          <button
            type="button"
            onClick={openRevisionsDrawer}
            className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] transition-colors hover:border-[var(--theme-action,#F58321)]"
          >
            Histórico
          </button>

          <button
            type="button"
            onClick={handlePreview}
            className="rounded-md border border-[var(--theme-primary,#241F21)] bg-white px-3 py-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] transition-colors hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
          >
            Pré-visualizar ↗
          </button>

          {canPublish && (hasUnpublishedChanges || currentStatus !== "PUBLISHED") ? (
            <button
              type="button"
              disabled={isPublishing}
              onClick={handlePublishDraft}
              className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
            >
              {isPublishing ? "Publicando..." : "Publicar alterações"}
            </button>
          ) : null}
        </div>
      </div>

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

      {/* Split-Screen Visual Canvas + Inspector */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Left/Center Canvas */}
        <section className="space-y-4 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
              Estrutura Visual da Página ({sections.length})
            </h2>
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white p-0.5 text-[11px] font-semibold">
                {(
                  [
                    { id: "desktop", label: "Desktop" },
                    { id: "tablet", label: "Tablet" },
                    { id: "mobile", label: "Mobile" },
                  ] as const
                ).map((vp) => (
                  <button
                    key={vp.id}
                    type="button"
                    onClick={() => setViewport(vp.id)}
                    className={`rounded px-2 py-0.5 ${
                      viewport === vp.id
                        ? "bg-[var(--theme-primary,#241F21)] text-white"
                        : "text-[var(--theme-text-secondary,#5C5C5C)]"
                    }`}
                  >
                    {vp.label}
                  </button>
                ))}
              </div>
              <span className="hidden text-xs text-[var(--theme-text-secondary,#5C5C5C)] sm:inline">
                Arraste por ⋮⋮ para reordenar
              </span>
            </div>
          </div>

          {sections.length === 0 ? (
            <div className="rounded-lg border-2 border-dashed border-[var(--theme-outline,#D4D6D9)] bg-white p-10 text-center">
              <p className="text-sm font-medium text-[var(--theme-on-surface,#241F21)]">
                Esta página ainda não possui blocos.
              </p>
              <button
                type="button"
                onClick={() => setInserterOpen(true)}
                className="mt-4 rounded-md bg-[var(--theme-action,#F58321)] px-4 py-2 text-xs font-bold uppercase text-[var(--theme-on-action,#241F21)]"
              >
                + Adicionar Primeiro Bloco
              </button>
            </div>
          ) : (
            <div
              className={`space-y-3 transition-all ${
                viewport === "mobile"
                  ? "mx-auto max-w-[390px]"
                  : viewport === "tablet"
                    ? "mx-auto max-w-[768px]"
                    : "w-full"
              }`}
            >
              {sections.map((section, idx) => {
                const meta =
                  SECTION_METADATA[section.type as SectionType] ??
                  ({ label: section.type, variants: ["default"] } as const);
                const isSelected = section.id === editingId;
                const isDragging = section.id === draggingId;
                const isDropTarget = section.id === dragOverId && draggingId !== section.id;
                const previewData = isSelected && editorMode === "visual" ? editData : section.data;

                return (
                  <article
                    key={section.id}
                    draggable
                    onDragStart={(e) => {
                      setDraggingId(section.id);
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", section.id);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverId !== section.id) {
                        setDragOverId(section.id);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverId === section.id) {
                        setDragOverId(null);
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      void handleDropOnSection(section.id);
                    }}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDragOverId(null);
                    }}
                    onClick={() => selectSection(section)}
                    className={`cursor-pointer rounded-lg border bg-white transition-all ${
                      isDragging ? "opacity-50" : "opacity-100"
                    } ${
                      isDropTarget
                        ? "border-2 border-[var(--theme-action,#F58321)] bg-[var(--theme-action,#F58321)]/5"
                        : isSelected
                          ? "border-[var(--theme-action,#F58321)] ring-2 ring-[#F58321]/40"
                          : "border-[var(--theme-outline,#D4D6D9)] hover:border-[var(--theme-primary,#241F21)]/40"
                    } ${!section.isVisible ? "opacity-75" : ""}`}
                  >
                    {/* Block Card Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--theme-outline,#D4D6D9)] px-4 py-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="cursor-grab select-none rounded bg-[var(--theme-surface-alt,#F2F3F4)] px-1.5 py-0.5 text-xs font-bold text-[var(--theme-text-secondary,#5C5C5C)] active:cursor-grabbing"
                          title="Arrastar para reordenar"
                        >
                          ⋮⋮
                        </span>
                        <span className="rounded bg-[var(--theme-primary,#241F21)] px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold uppercase tracking-wide text-[var(--theme-on-surface,#241F21)]">
                            {meta.label}
                          </p>
                          <p className="truncate text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                            {getSectionSummary(section.type, previewData)}
                          </p>
                        </div>
                      </div>

                      <div
                        className="flex flex-wrap items-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleVisibility(section)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            section.isVisible
                              ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                              : "bg-zinc-200 text-zinc-700 hover:bg-zinc-300"
                          }`}
                        >
                          {section.isVisible ? "Visível" : "Oculto"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMove(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Mover para cima"
                          className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2 py-1 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)] disabled:opacity-40"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMove(idx, 1)}
                          disabled={idx === sections.length - 1}
                          aria-label="Mover para baixo"
                          className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2 py-1 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)] disabled:opacity-40"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(section.id)}
                          className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2 py-1 text-xs font-medium text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
                        >
                          Duplicar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(section.id)}
                          className="rounded border border-red-200 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          Excluir
                        </button>
                      </div>
                    </div>

                    {/* Visual Miniature Preview */}
                    <div className="p-3">{renderSectionMiniPreview(section.type, previewData)}</div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Sticky Inspector */}
        <aside className="xl:sticky xl:top-20 xl:col-span-5">
          {activeSection ? (
            <form
              onSubmit={handleSaveEdit}
              className="overflow-hidden rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white shadow-2xs"
            >
              <div className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--theme-action,#A34C00)]">
                      Inspetor do Bloco
                    </span>
                    <h3 className="font-display text-lg font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
                      {SECTION_METADATA[activeSection.type as SectionType]?.label ??
                        activeSection.type}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white p-0.5">
                      <button
                        type="button"
                        onClick={handleUndo}
                        disabled={!canUndo}
                        title="Desfazer (Ctrl+Z)"
                        className="rounded px-2 py-1 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)] disabled:opacity-40"
                      >
                        ↶
                      </button>
                      <button
                        type="button"
                        onClick={handleRedo}
                        disabled={!canRedo}
                        title="Refazer (Ctrl+Shift+Z)"
                        className="rounded px-2 py-1 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)] disabled:opacity-40"
                      >
                        ↷
                      </button>
                    </div>
                    {canEditRawJson ? (
                      <div className="inline-flex rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white p-0.5">
                        <button
                          type="button"
                          onClick={() => handleSwitchMode("visual")}
                          className={`rounded px-2.5 py-1 text-xs font-semibold ${
                            editorMode === "visual"
                              ? "bg-[var(--theme-primary,#241F21)] text-white"
                              : "text-[var(--theme-text-secondary,#5C5C5C)] hover:text-[var(--theme-on-surface,#241F21)]"
                          }`}
                        >
                          Visual
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSwitchMode("json")}
                          className={`rounded px-2.5 py-1 text-xs font-semibold ${
                            editorMode === "json"
                              ? "bg-[var(--theme-primary,#241F21)] text-white"
                              : "text-[var(--theme-text-secondary,#5C5C5C)] hover:text-[var(--theme-on-surface,#241F21)]"
                          }`}
                        >
                          JSON
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                      Variante visual
                    </label>
                    <select
                      aria-label="Variante visual"
                      value={editVariant}
                      onChange={(e) => handleVariantChange(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--theme-on-surface,#241F21)]"
                    >
                      {(
                        SECTION_METADATA[activeSection.type as SectionType]?.variants ?? ["default"]
                      ).map((variant) => (
                        <option key={variant} value={variant}>
                          {variant}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end pb-1">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]">
                      <input
                        type="checkbox"
                        checked={editVisible}
                        onChange={(e) => handleVisibleChange(e.target.checked)}
                        className="h-4 w-4 rounded border-[var(--theme-outline,#D4D6D9)] text-[var(--theme-action,#F58321)] focus:ring-[var(--theme-action,#F58321)]"
                      />
                      <span>Exibir bloco no site</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="max-h-[60vh] overflow-y-auto p-4">
                {editorMode === "visual" ? (
                  <SectionVisualForm
                    sectionType={activeSection.type as SectionType}
                    data={editData}
                    onChange={handleVisualDataChange}
                  />
                ) : (
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                      Dados estruturados (JSON)
                    </label>
                    <textarea
                      rows={14}
                      value={editJson}
                      onChange={(e) => setEditJson(e.target.value)}
                      className="w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-3 font-mono text-xs text-[var(--theme-on-surface,#241F21)]"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-[var(--theme-outline,#D4D6D9)] bg-white p-4">
                <button
                  type="button"
                  onClick={() => {
                    if (
                      isDirty &&
                      !window.confirm("Existem alterações não salvas. Deseja fechar mesmo assim?")
                    ) {
                      return;
                    }
                    setEditingId(null);
                  }}
                  className="rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-xs font-semibold text-[var(--theme-text-secondary,#5C5C5C)] hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
                >
                  Fechar
                </button>
                <div className="flex items-center gap-2">
                  {isDirty ? (
                    <span className="text-[11px] font-semibold text-amber-700">Não salvo</span>
                  ) : null}
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="rounded-md bg-[var(--theme-action,#F58321)] px-5 py-2 text-xs font-bold uppercase tracking-wide text-[var(--theme-on-action,#241F21)] transition-opacity hover:opacity-90 disabled:opacity-60"
                  >
                    {isSaving ? "Salvando..." : "Salvar rascunho"}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="rounded-lg border border-dashed border-[var(--theme-outline,#D4D6D9)] bg-white p-8 text-center">
              <p className="font-display text-lg font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
                Nenhum bloco selecionado
              </p>
              <p className="mt-1 text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                Clique em qualquer bloco na estrutura à esquerda para editar seus textos, botões e
                imagens visualmente.
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* Gutenberg-style Visual Block Inserter Modal */}
      {inserterOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Adicionar novo bloco"
        >
          <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--theme-outline,#D4D6D9)] px-6 py-4">
              <div>
                <h2 className="font-display text-2xl font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
                  Biblioteca de Blocos
                </h2>
                <p className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                  Escolha o tipo de seção visual para adicionar ao final da página.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInserterOpen(false)}
                className="rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-1.5 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
              >
                Fechar ✕
              </button>
            </div>

            <div className="space-y-6 overflow-y-auto p-6">
              {(["Estrutura", "Catálogo", "Prova & Mídia"] as const).map((cat) => (
                <div key={cat} className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--theme-action,#A34C00)]">
                    {cat}
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {SECTION_TYPES.filter(
                      (type) => SECTION_INSERTER_DESCRIPTIONS[type].category === cat,
                    ).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleAddSection(type)}
                        className="flex flex-col items-start gap-1 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-3.5 text-left transition-all hover:border-[var(--theme-action,#F58321)] hover:bg-white hover:shadow-xs"
                      >
                        <span className="text-xs font-bold text-[var(--theme-on-surface,#241F21)]">
                          {SECTION_METADATA[type].label}
                        </span>
                        <span className="text-[11px] leading-snug text-[var(--theme-text-secondary,#5C5C5C)]">
                          {SECTION_INSERTER_DESCRIPTIONS[type].desc}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
      {seoDrawerOpen ? (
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
                <h2 className="font-display text-xl font-bold uppercase">{metaTitle}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSeoDrawerOpen(false)}
                className="rounded border border-[#3E3739] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Fechar ✕
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setErrorMessage(null);
                setMessage(null);
                setIsSaving(true);
                try {
                  const res = await adminFetch(`/api/admin/pages/${pageId}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      title: metaTitle,
                      slug: metaSlug.trim() || undefined,
                      summary: metaSummary.trim() || null,
                      seoTitle: metaSeo.seoTitle.trim() || null,
                      seoDescription: metaSeo.seoDescription.trim() || null,
                      canonicalUrl: metaSeo.canonicalUrl?.trim() || null,
                      ogImageUrl: metaSeo.ogImageUrl?.trim() || null,
                      robotsIndex: metaSeo.robotsIndex,
                      robotsFollow: metaSeo.robotsFollow,
                      createRedirectOnSlugChange,
                    }),
                  });
                  if (!res.ok) {
                    const body = (await res.json().catch(() => null)) as {
                      error?: { message?: string };
                    } | null;
                    setErrorMessage(body?.error?.message ?? "Erro ao atualizar SEO da página.");
                    return;
                  }
                  setSeoDrawerOpen(false);
                  setMessage("Configurações e SEO da página atualizados!");
                  router.refresh();
                } finally {
                  setIsSaving(false);
                }
              }}
              className="flex flex-1 flex-col overflow-hidden"
            >
              <div className="flex-1 space-y-4 overflow-y-auto p-6">
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                    Título da Página *
                  </label>
                  <input
                    required
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                    Slug URL *
                  </label>
                  <input
                    required
                    value={metaSlug}
                    onChange={(e) => setMetaSlug(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 font-mono text-sm text-[var(--theme-on-surface,#241F21)]"
                  />
                  {currentStatus === "PUBLISHED" &&
                  pageMeta?.slug &&
                  metaSlug.trim() !== pageMeta.slug ? (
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
                    value={metaSummary}
                    onChange={(e) => setMetaSummary(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
                  />
                </div>
                <SeoFieldsPanel
                  value={metaSeo}
                  onChange={setMetaSeo}
                  fallbackTitle={metaTitle}
                  fallbackDescription={metaSummary}
                  previewPath={metaSlug === "home" ? "/" : `/${metaSlug}`}
                  showCanonical
                  showOgImage
                />
              </div>
              <div className="flex items-center justify-end gap-2 border-t border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-6 py-4">
                <button
                  type="button"
                  onClick={() => setSeoDrawerOpen(false)}
                  className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-4 py-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-md bg-[var(--theme-action,#F58321)] px-5 py-2 text-xs font-bold uppercase text-[var(--theme-on-action,#241F21)] disabled:opacity-60"
                >
                  {isSaving ? "Salvando..." : "Salvar SEO"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {revisionsOpen ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-label="Histórico de versões da página"
        >
          <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-primary,#241F21)] px-6 py-4 text-white">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-action,#F58321)]">
                  Versionamento
                </p>
                <h2 className="font-display text-xl font-bold uppercase">Histórico de Versões</h2>
              </div>
              <button
                type="button"
                onClick={() => setRevisionsOpen(false)}
                className="rounded border border-[#3E3739] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Fechar ✕
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-6">
              {loadingRevisions ? (
                <p className="text-sm text-[var(--theme-text-secondary,#5C5C5C)]">
                  Carregando versões...
                </p>
              ) : revisions.length === 0 ? (
                <p className="text-sm text-[var(--theme-text-secondary,#5C5C5C)]">
                  Nenhuma revisão registrada ainda.
                </p>
              ) : (
                revisions.map((rev) => (
                  <div
                    key={rev.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[#F9F9FA] p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[var(--theme-primary,#241F21)] px-2 py-0.5 text-[11px] font-bold text-white">
                          v{rev.version}
                        </span>
                        <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] font-semibold text-zinc-700">
                          {rev.status}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm font-semibold text-[var(--theme-on-surface,#241F21)]">
                        {rev.title}
                      </p>
                      <p className="text-[11px] text-[var(--theme-text-secondary,#5C5C5C)]">
                        {new Date(rev.createdAt).toLocaleString("pt-BR")}
                        {rev.createdByUser ? ` · ${rev.createdByUser.name}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRestoreRevision(rev.id, rev.version)}
                      className="shrink-0 rounded-md border border-[var(--theme-primary,#241F21)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
                    >
                      Restaurar
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
