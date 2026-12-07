"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { MediaPickerModal } from "@/components/admin/media-picker";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { adminFetch, extractAdminBasePathFromPathname, withTenantApiPath } from "@/lib/admin/paths";

export interface BannerRow {
  id: string;
  title: string;
  placement: string;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  desktopImageId?: string | null;
  mobileImageId?: string | null;
  status: string;
  startsAt?: string | Date | null;
  endsAt?: string | Date | null;
  position?: number;
}

export interface PromotionRow {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  rules?: string | null;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  status: string;
  startsAt?: string | Date | null;
  endsAt?: string | Date | null;
}

export interface ProjectRow {
  id: string;
  title: string;
  slug: string;
  clientSector: string | null;
  summary?: string | null;
  bodySanitized?: string | null;
  coverImageId?: string | null;
  status: string;
  publishedAt?: string | Date | null;
}

export interface MediaOption {
  id: string;
  originalFilename: string;
  altText?: string | null;
}

type ActiveTab = "banners" | "promotions" | "projects";

function toDatetimeLocalValue(val?: string | Date | null): string {
  if (!val) return "";
  const date = typeof val === "string" ? new Date(val) : val;
  if (Number.isNaN(date.getTime())) return "";
  const tzOffsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - tzOffsetMs).toISOString().slice(0, 16);
}

function toIsoOrNull(localStr: string): string | null {
  if (!localStr.trim()) return null;
  const date = new Date(localStr);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function formatDateRange(start?: string | Date | null, end?: string | Date | null): string {
  const fmt = (d?: string | Date | null) => {
    if (!d) return null;
    const dt = typeof d === "string" ? new Date(d) : d;
    if (Number.isNaN(dt.getTime())) return null;
    return dt.toLocaleDateString("pt-BR");
  };
  const s = fmt(start);
  const e = fmt(end);
  if (s && e) return `${s} – ${e}`;
  if (s) return `A partir de ${s}`;
  if (e) return `Até ${e}`;
  return "Sempre ativo";
}

function StatusPill({ status }: { status: string }) {
  const published = status === "PUBLISHED";
  return (
    <span
      className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
        published ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
      }`}
    >
      {published ? "Publicado" : "Rascunho"}
    </span>
  );
}

function MediaAssetPicker({
  label,
  selectedId,
  mediaList,
  onSelect,
  onUploaded,
}: {
  label: string;
  selectedId: string | null;
  mediaList: MediaOption[];
  onSelect: (id: string | null) => void;
  onUploaded: (asset: MediaOption) => void;
  onError?: (msg: string) => void;
}) {
  const pathname = usePathname();
  const basePath = extractAdminBasePathFromPathname(pathname);
  const [pickerOpen, setPickerOpen] = useState(false);
  const selectedAsset = mediaList.find((m) => m.id === selectedId) ?? null;

  return (
    <div className="space-y-3 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-[var(--theme-on-surface,#241F21)]">
          {label}
        </span>
        <div className="flex items-center gap-2">
          {selectedId ? (
            <button
              type="button"
              onClick={() => onSelect(null)}
              className="rounded border border-red-200 bg-white px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
            >
              Remover imagem
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="rounded bg-[var(--theme-primary,#241F21)] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#2E282A]"
          >
            Biblioteca de Mídia
          </button>
        </div>
      </div>

      {selectedId ? (
        <div className="overflow-hidden rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={withTenantApiPath(basePath, `/api/media/${selectedId}`)}
            alt={selectedAsset?.altText ?? selectedAsset?.originalFilename ?? "Imagem selecionada"}
            className="h-36 w-full object-cover"
          />
          {selectedAsset ? (
            <p className="border-t border-[var(--theme-outline,#D4D6D9)] px-3 py-1.5 text-[11px] font-medium text-[var(--theme-text-secondary,#5C5C5C)]">
              Selecionada: {selectedAsset.originalFilename}
            </p>
          ) : null}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="w-full rounded border border-dashed border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-5 text-center text-xs font-medium text-[var(--theme-text-secondary,#5C5C5C)] hover:border-[var(--theme-action,#F58321)] hover:text-[var(--theme-on-surface,#241F21)]"
        >
          Nenhuma imagem vinculada. Clique para escolher ou enviar uma nova foto.
        </button>
      )}

      <MediaPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        mode="single"
        acceptType="image"
        selectedIds={selectedId ? [selectedId] : []}
        onSelectAssets={(selected) => {
          const asset = selected[0];
          if (!asset) return;
          onUploaded({
            id: asset.id,
            originalFilename: asset.originalFilename,
            altText: asset.altText,
          });
          onSelect(asset.id);
        }}
      />
    </div>
  );
}

const FIXED_PLACEMENTS = [
  { value: "home-top", label: "Fixo • Topo da Home" },
  { value: "home-mid", label: "Fixo • Meio da Home" },
  { value: "catalog-top", label: "Fixo • Topo Catálogo" },
] as const;

type BannerMode = "fixed" | "floating";
type FloatingScope = "all" | "home" | "specific";

function formatPlacementBadge(placement: string): string {
  if (placement === "floating:all") return "Flutuante • Todas as páginas";
  if (placement === "floating:home") return "Flutuante • Somente Home";
  if (placement.startsWith("floating:/")) {
    return `Flutuante • ${placement.slice("floating:".length)}`;
  }
  const fixedMatch = FIXED_PLACEMENTS.find((p) => p.value === placement);
  return fixedMatch ? fixedMatch.label : placement;
}

function parseBannerPlacement(rawPlacement?: string | null): {
  mode: BannerMode;
  fixedPlacement: string;
  floatingScope: FloatingScope;
  floatingSpecificPath: string;
} {
  const value = rawPlacement?.trim() || "home-top";
  if (value === "floating:all") {
    return {
      mode: "floating",
      fixedPlacement: "home-top",
      floatingScope: "all",
      floatingSpecificPath: "/equipamentos",
    };
  }
  if (value === "floating:home") {
    return {
      mode: "floating",
      fixedPlacement: "home-top",
      floatingScope: "home",
      floatingSpecificPath: "/equipamentos",
    };
  }
  if (value.startsWith("floating:/")) {
    return {
      mode: "floating",
      fixedPlacement: "home-top",
      floatingScope: "specific",
      floatingSpecificPath: value.slice("floating:".length),
    };
  }
  return {
    mode: "fixed",
    fixedPlacement: value,
    floatingScope: "all",
    floatingSpecificPath: "/equipamentos",
  };
}

function buildBannerPlacement(
  mode: BannerMode,
  fixedPlacement: string,
  floatingScope: FloatingScope,
  floatingSpecificPath: string,
): string {
  if (mode === "fixed") {
    return fixedPlacement || "home-top";
  }
  if (floatingScope === "all") return "floating:all";
  if (floatingScope === "home") return "floating:home";
  const trimmed = floatingSpecificPath.trim() || "/equipamentos";
  const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `floating:${normalized}`;
}

const inputCls =
  "mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none focus:ring-1 focus:ring-[var(--theme-action,#F58321)]";
const labelCls =
  "block text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)]";

export function CampaignsManager({
  initialBanners,
  initialPromotions,
  initialProjects,
  initialMedia,
  availablePages = [],
}: {
  initialBanners: BannerRow[];
  initialPromotions: PromotionRow[];
  initialProjects: ProjectRow[];
  initialMedia: MediaOption[];
  availablePages?: Array<{ slug: string; title: string }>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const basePath = extractAdminBasePathFromPathname(pathname);
  const [activeTab, setActiveTab] = useState<ActiveTab>("projects");
  const [search, setSearch] = useState("");

  const [banners, setBanners] = useState<BannerRow[]>(initialBanners);
  const [promotions, setPromotions] = useState<PromotionRow[]>(initialPromotions);
  const [projects, setProjects] = useState<ProjectRow[]>(initialProjects);
  const [mediaList, setMediaList] = useState<MediaOption[]>(initialMedia);

  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Banner Drawer State
  const [bannerDrawerOpen, setBannerDrawerOpen] = useState(false);
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerMode, setBannerMode] = useState<BannerMode>("fixed");
  const [bannerPlacement, setBannerPlacement] = useState("home-top");
  const [bannerFloatingScope, setBannerFloatingScope] = useState<FloatingScope>("all");
  const [bannerFloatingPath, setBannerFloatingPath] = useState("/equipamentos");
  const [bannerPosition, setBannerPosition] = useState(0);
  const [bannerStatus, setBannerStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [bannerCtaLabel, setBannerCtaLabel] = useState("");
  const [bannerCtaHref, setBannerCtaHref] = useState("");
  const [bannerStartsAt, setBannerStartsAt] = useState("");
  const [bannerEndsAt, setBannerEndsAt] = useState("");
  const [bannerDesktopImageId, setBannerDesktopImageId] = useState<string | null>(null);
  const [bannerMobileImageId, setBannerMobileImageId] = useState<string | null>(null);

  // Promotion Drawer State
  const [promoDrawerOpen, setPromoDrawerOpen] = useState(false);
  const [editingPromoId, setEditingPromoId] = useState<string | null>(null);
  const [promoTitle, setPromoTitle] = useState("");
  const [promoSlug, setPromoSlug] = useState("");
  const [promoStatus, setPromoStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [promoDescription, setPromoDescription] = useState("");
  const [promoRules, setPromoRules] = useState("");
  const [promoCtaLabel, setPromoCtaLabel] = useState("");
  const [promoCtaHref, setPromoCtaHref] = useState("");
  const [promoStartsAt, setPromoStartsAt] = useState("");
  const [promoEndsAt, setPromoEndsAt] = useState("");

  // Project Drawer State
  const [projectDrawerOpen, setProjectDrawerOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [projectTitle, setProjectTitle] = useState("");
  const [projectSlug, setProjectSlug] = useState("");
  const [projectSector, setProjectSector] = useState("");
  const [projectStatus, setProjectStatus] = useState<"DRAFT" | "PUBLISHED">("PUBLISHED");
  const [projectSummary, setProjectSummary] = useState("");
  const [projectBodyHtml, setProjectBodyHtml] = useState("");
  const [projectCoverImageId, setProjectCoverImageId] = useState<string | null>(null);

  async function reloadAll() {
    const [bRes, pRes, prRes] = await Promise.all([
      adminFetch("/api/admin/banners"),
      adminFetch("/api/admin/promotions"),
      adminFetch("/api/admin/projects"),
    ]);
    if (bRes.ok) {
      const data = (await bRes.json()) as { banners: BannerRow[] };
      setBanners(data.banners);
    }
    if (pRes.ok) {
      const data = (await pRes.json()) as { promotions: PromotionRow[] };
      setPromotions(data.promotions);
    }
    if (prRes.ok) {
      const data = (await prRes.json()) as { projects: ProjectRow[] };
      setProjects(data.projects);
    }
    router.refresh();
  }

  function handleMediaUploaded(asset: MediaOption) {
    setMediaList((prev) => [asset, ...prev.filter((item) => item.id !== asset.id)]);
  }

  // Open Banner Create / Edit
  function openNewBanner() {
    setEditingBannerId(null);
    setBannerTitle("");
    setBannerMode("fixed");
    setBannerPlacement("home-top");
    setBannerFloatingScope("all");
    setBannerFloatingPath("/equipamentos");
    setBannerPosition(0);
    setBannerStatus("DRAFT");
    setBannerCtaLabel("");
    setBannerCtaHref("");
    setBannerStartsAt("");
    setBannerEndsAt("");
    setBannerDesktopImageId(null);
    setBannerMobileImageId(null);
    setErrorMessage(null);
    setBannerDrawerOpen(true);
  }

  function openEditBanner(b: BannerRow) {
    const parsed = parseBannerPlacement(b.placement);
    setEditingBannerId(b.id);
    setBannerTitle(b.title);
    setBannerMode(parsed.mode);
    setBannerPlacement(parsed.fixedPlacement);
    setBannerFloatingScope(parsed.floatingScope);
    setBannerFloatingPath(parsed.floatingSpecificPath);
    setBannerPosition(b.position ?? 0);
    setBannerStatus(b.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT");
    setBannerCtaLabel(b.ctaLabel ?? "");
    setBannerCtaHref(b.ctaHref ?? "");
    setBannerStartsAt(toDatetimeLocalValue(b.startsAt));
    setBannerEndsAt(toDatetimeLocalValue(b.endsAt));
    setBannerDesktopImageId(b.desktopImageId ?? null);
    setBannerMobileImageId(b.mobileImageId ?? null);
    setErrorMessage(null);
    setBannerDrawerOpen(true);
  }

  async function handleSaveBanner(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setMessage(null);
    setIsSaving(true);
    try {
      const computedPlacement = buildBannerPlacement(
        bannerMode,
        bannerPlacement,
        bannerFloatingScope,
        bannerFloatingPath,
      );
      const payload = {
        title: bannerTitle,
        placement: computedPlacement,
        position: Number(bannerPosition) || 0,
        status: bannerStatus,
        ctaLabel: bannerCtaLabel.trim() || null,
        ctaHref: bannerCtaHref.trim() || null,
        startsAt: toIsoOrNull(bannerStartsAt),
        endsAt: toIsoOrNull(bannerEndsAt),
        desktopImageId: bannerDesktopImageId,
        mobileImageId: bannerMobileImageId,
      };
      const url = editingBannerId ? `/api/admin/banners/${editingBannerId}` : "/api/admin/banners";
      const method = editingBannerId ? "PATCH" : "POST";

      const res = await adminFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setErrorMessage(body?.error?.message ?? "Erro ao salvar banner.");
        return;
      }
      setBannerDrawerOpen(false);
      setMessage(editingBannerId ? "Banner atualizado!" : "Banner criado!");
      await reloadAll();
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggleBannerStatus(b: BannerRow) {
    const nextStatus = b.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await adminFetch(`/api/admin/banners/${b.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setMessage(nextStatus === "PUBLISHED" ? "Banner publicado." : "Banner movido para rascunho.");
      await reloadAll();
    }
  }

  async function handleDeleteBanner(b: BannerRow) {
    if (!window.confirm(`Excluir o banner "${b.title}"?`)) return;
    const res = await adminFetch(`/api/admin/banners/${b.id}`, { method: "DELETE" });
    if (res.ok) {
      setMessage("Banner excluído.");
      await reloadAll();
    }
  }

  // Open Promotion Create / Edit
  function openNewPromotion() {
    setEditingPromoId(null);
    setPromoTitle("");
    setPromoSlug("");
    setPromoStatus("DRAFT");
    setPromoDescription("");
    setPromoRules("");
    setPromoCtaLabel("");
    setPromoCtaHref("");
    setPromoStartsAt("");
    setPromoEndsAt("");
    setErrorMessage(null);
    setPromoDrawerOpen(true);
  }

  function openEditPromotion(p: PromotionRow) {
    setEditingPromoId(p.id);
    setPromoTitle(p.title);
    setPromoSlug(p.slug);
    setPromoStatus(p.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT");
    setPromoDescription(p.description ?? "");
    setPromoRules(p.rules ?? "");
    setPromoCtaLabel(p.ctaLabel ?? "");
    setPromoCtaHref(p.ctaHref ?? "");
    setPromoStartsAt(toDatetimeLocalValue(p.startsAt));
    setPromoEndsAt(toDatetimeLocalValue(p.endsAt));
    setErrorMessage(null);
    setPromoDrawerOpen(true);
  }

  async function handleSavePromotion(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setMessage(null);
    setIsSaving(true);
    try {
      const payload = {
        title: promoTitle,
        slug: promoSlug.trim() || undefined,
        status: promoStatus,
        description: promoDescription.trim() || null,
        rules: promoRules.trim() || null,
        ctaLabel: promoCtaLabel.trim() || null,
        ctaHref: promoCtaHref.trim() || null,
        startsAt: toIsoOrNull(promoStartsAt),
        endsAt: toIsoOrNull(promoEndsAt),
      };
      const url = editingPromoId
        ? `/api/admin/promotions/${editingPromoId}`
        : "/api/admin/promotions";
      const method = editingPromoId ? "PATCH" : "POST";

      const res = await adminFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setErrorMessage(body?.error?.message ?? "Erro ao salvar promoção.");
        return;
      }
      setPromoDrawerOpen(false);
      setMessage(editingPromoId ? "Promoção atualizada!" : "Promoção criada!");
      await reloadAll();
    } finally {
      setIsSaving(false);
    }
  }

  async function handleTogglePromoStatus(p: PromotionRow) {
    const nextStatus = p.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await adminFetch(`/api/admin/promotions/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setMessage(nextStatus === "PUBLISHED" ? "Promoção publicada." : "Movida para rascunho.");
      await reloadAll();
    }
  }

  async function handleDeletePromotion(p: PromotionRow) {
    if (!window.confirm(`Excluir a promoção "${p.title}"?`)) return;
    const res = await adminFetch(`/api/admin/promotions/${p.id}`, { method: "DELETE" });
    if (res.ok) {
      setMessage("Promoção excluída.");
      await reloadAll();
    }
  }

  // Open Project Create / Edit
  function openNewProject() {
    setEditingProjectId(null);
    setProjectTitle("");
    setProjectSlug("");
    setProjectSector("");
    setProjectStatus("PUBLISHED");
    setProjectSummary("");
    setProjectBodyHtml("");
    setProjectCoverImageId(null);
    setErrorMessage(null);
    setProjectDrawerOpen(true);
  }

  function openEditProject(pr: ProjectRow) {
    setEditingProjectId(pr.id);
    setProjectTitle(pr.title);
    setProjectSlug(pr.slug);
    setProjectSector(pr.clientSector ?? "");
    setProjectStatus(pr.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT");
    setProjectSummary(pr.summary ?? "");
    setProjectBodyHtml(pr.bodySanitized ?? "");
    setProjectCoverImageId(pr.coverImageId ?? null);
    setErrorMessage(null);
    setProjectDrawerOpen(true);
  }

  async function handleSaveProject(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setMessage(null);
    setIsSaving(true);
    try {
      const payload = {
        title: projectTitle,
        slug: projectSlug.trim() || undefined,
        clientSector: projectSector.trim() || null,
        status: projectStatus,
        summary: projectSummary.trim() || null,
        bodyHtml: projectBodyHtml.trim() || null,
        coverImageId: projectCoverImageId,
      };
      const url = editingProjectId
        ? `/api/admin/projects/${editingProjectId}`
        : "/api/admin/projects";
      const method = editingProjectId ? "PATCH" : "POST";

      const res = await adminFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setErrorMessage(body?.error?.message ?? "Erro ao salvar projeto/case.");
        return;
      }
      setProjectDrawerOpen(false);
      setMessage(editingProjectId ? "Projeto/case atualizado!" : "Projeto/case criado!");
      await reloadAll();
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggleProjectStatus(pr: ProjectRow) {
    const nextStatus = pr.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await adminFetch(`/api/admin/projects/${pr.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setMessage(nextStatus === "PUBLISHED" ? "Projeto publicado." : "Movido para rascunho.");
      await reloadAll();
    }
  }

  async function handleDeleteProject(pr: ProjectRow) {
    if (!window.confirm(`Excluir o projeto/case "${pr.title}"?`)) return;
    const res = await adminFetch(`/api/admin/projects/${pr.id}`, { method: "DELETE" });
    if (res.ok) {
      setMessage("Projeto/case excluído.");
      await reloadAll();
    }
  }

  const term = search.trim().toLowerCase();
  const filteredBanners = banners.filter(
    (b) =>
      !term || b.title.toLowerCase().includes(term) || b.placement.toLowerCase().includes(term),
  );
  const filteredPromotions = promotions.filter(
    (p) =>
      !term ||
      p.title.toLowerCase().includes(term) ||
      p.slug.toLowerCase().includes(term) ||
      (p.description ?? "").toLowerCase().includes(term),
  );
  const filteredProjects = projects.filter(
    (pr) =>
      !term ||
      pr.title.toLowerCase().includes(term) ||
      (pr.clientSector ?? "").toLowerCase().includes(term) ||
      (pr.summary ?? "").toLowerCase().includes(term),
  );

  function openCreateForActiveTab() {
    if (activeTab === "banners") openNewBanner();
    else if (activeTab === "promotions") openNewPromotion();
    else openNewProject();
  }

  const createLabel =
    activeTab === "banners"
      ? "+ Novo Banner"
      : activeTab === "promotions"
        ? "+ Nova Promoção"
        : "+ Novo Projeto / Case";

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

      {/* Responsive Tabbed Toolbar (no cramped 3-column overflow) */}
      <div className="flex flex-col gap-4 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "projects", label: `Projetos / Cases (${projects.length})` },
              { key: "banners", label: `Banners (${banners.length})` },
              { key: "promotions", label: `Promoções (${promotions.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === tab.key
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
            placeholder="Filtrar..."
            className="min-w-0 flex-1 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-3 py-1.5 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:bg-white focus:outline-none sm:w-52 sm:flex-none"
          />
          <button
            type="button"
            onClick={openCreateForActiveTab}
            className="shrink-0 rounded-md bg-[var(--theme-action,#F58321)] px-4 py-2 text-xs font-bold uppercase tracking-wide text-[var(--theme-on-action,#241F21)] hover:opacity-90"
          >
            {createLabel}
          </button>
        </div>
      </div>

      {/* TAB 1: PROJETOS / CASES */}
      {activeTab === "projects" ? (
        <div className="overflow-x-auto rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white">
          {filteredProjects.length === 0 ? (
            <p className="p-8 text-center text-sm text-[var(--theme-text-secondary,#5C5C5C)]">
              Nenhum projeto ou case encontrado.
            </p>
          ) : (
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)]">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                    Projeto / Case
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                    Segmento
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
                {filteredProjects.map((pr) => {
                  const isPublished = pr.status === "PUBLISHED";
                  return (
                    <tr key={pr.id} className="hover:bg-[var(--theme-surface-alt,#F2F3F4)]/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-16 shrink-0 overflow-hidden rounded border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)]">
                            {pr.coverImageId ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={withTenantApiPath(basePath, `/api/media/${pr.coverImageId}`)}
                                alt={pr.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-[10px] font-medium text-[var(--theme-text-secondary,#5C5C5C)]">
                                Padrão
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[var(--theme-on-surface,#241F21)]">
                              {pr.title}
                            </p>
                            {pr.summary ? (
                              <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                                {pr.summary}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-[var(--theme-text-secondary,#5C5C5C)]">
                        {pr.clientSector || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill status={pr.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditProject(pr)}
                            className="rounded bg-[var(--theme-primary,#241F21)] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#2E282A]"
                          >
                            Editar
                          </button>
                          {isPublished ? (
                            <a
                              href="/projetos"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2.5 py-1 text-xs font-medium text-[var(--theme-on-surface,#241F21)] hover:border-[var(--theme-action,#F58321)]"
                            >
                              Ver ↗
                            </a>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => handleToggleProjectStatus(pr)}
                            className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2.5 py-1 text-xs font-medium text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
                          >
                            {isPublished ? "Rascunho" : "Publicar"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(pr)}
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
      ) : null}

      {/* TAB 2: BANNERS */}
      {activeTab === "banners" ? (
        <div className="overflow-x-auto rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white">
          {filteredBanners.length === 0 ? (
            <p className="p-8 text-center text-sm text-[var(--theme-text-secondary,#5C5C5C)]">
              Nenhum banner encontrado.
            </p>
          ) : (
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)]">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                    Banner
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                    Local & CTA
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                    Vigência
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
                {filteredBanners.map((b) => {
                  const isPublished = b.status === "PUBLISHED";
                  return (
                    <tr key={b.id} className="hover:bg-[var(--theme-surface-alt,#F2F3F4)]/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-16 shrink-0 overflow-hidden rounded border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)]">
                            {b.desktopImageId ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={withTenantApiPath(basePath, `/api/media/${b.desktopImageId}`)}
                                alt={b.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-[10px] text-[var(--theme-text-secondary,#5C5C5C)]">
                                Faixa
                              </div>
                            )}
                          </div>
                          <p className="font-semibold text-[var(--theme-on-surface,#241F21)]">
                            {b.title}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                        <span
                          className={`inline-block rounded px-2 py-0.5 font-semibold ${
                            b.placement.startsWith("floating:")
                              ? "bg-[var(--theme-action,#F58321)]/15 text-[var(--theme-action,#A34C00)]"
                              : "bg-[var(--theme-surface-alt,#F2F3F4)] text-[var(--theme-on-surface,#241F21)]"
                          }`}
                        >
                          {formatPlacementBadge(b.placement)}
                        </span>
                        {b.ctaLabel ? (
                          <p className="mt-1">
                            CTA: {b.ctaLabel} ({b.ctaHref || "#"})
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                        {formatDateRange(b.startsAt, b.endsAt)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill status={b.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditBanner(b)}
                            className="rounded bg-[var(--theme-primary,#241F21)] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#2E282A]"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleBannerStatus(b)}
                            className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2.5 py-1 text-xs font-medium text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
                          >
                            {isPublished ? "Rascunho" : "Publicar"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteBanner(b)}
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
      ) : null}

      {/* TAB 3: PROMOÇÕES */}
      {activeTab === "promotions" ? (
        <div className="overflow-x-auto rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white">
          {filteredPromotions.length === 0 ? (
            <p className="p-8 text-center text-sm text-[var(--theme-text-secondary,#5C5C5C)]">
              Nenhuma promoção encontrada.
            </p>
          ) : (
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)]">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                    Promoção
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                    Vigência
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
                {filteredPromotions.map((p) => {
                  const isPublished = p.status === "PUBLISHED";
                  return (
                    <tr key={p.id} className="hover:bg-[var(--theme-surface-alt,#F2F3F4)]/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[var(--theme-on-surface,#241F21)]">
                          {p.title}
                        </p>
                        {p.description ? (
                          <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                            {p.description}
                          </p>
                        ) : (
                          <p className="font-mono text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                            /{p.slug}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                        {formatDateRange(p.startsAt, p.endsAt)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill status={p.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditPromotion(p)}
                            className="rounded bg-[var(--theme-primary,#241F21)] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#2E282A]"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTogglePromoStatus(p)}
                            className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2.5 py-1 text-xs font-medium text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
                          >
                            {isPublished ? "Rascunho" : "Publicar"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePromotion(p)}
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
      ) : null}

      {/* SLIDE-OVER DRAWER: PROJETO / CASE */}
      {projectDrawerOpen ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-label={editingProjectId ? "Editar Projeto / Case" : "Novo Projeto / Case"}
        >
          <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-primary,#241F21)] px-6 py-4 text-white">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-action,#F58321)]">
                  Projetos & Instalações
                </p>
                <h2 className="font-display text-2xl font-bold uppercase">
                  {editingProjectId ? `Editar: ${projectTitle}` : "Novo Projeto / Case"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setProjectDrawerOpen(false)}
                className="rounded border border-[#3E3739] px-3 py-1.5 text-xs font-semibold text-white hover:border-[var(--theme-action,#F58321)]"
              >
                Fechar ✕
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-4 overflow-y-auto p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Título do Projeto / Case *</label>
                    <input
                      required
                      value={projectTitle}
                      onChange={(e) => setProjectTitle(e.target.value)}
                      placeholder="Ex.: Unidade Integrada de Moagem"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Slug URL (opcional)</label>
                    <input
                      value={projectSlug}
                      onChange={(e) => setProjectSlug(e.target.value)}
                      placeholder="unidade-integrada-moagem"
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Segmento / Setor do Cliente</label>
                    <input
                      value={projectSector}
                      onChange={(e) => setProjectSector(e.target.value)}
                      placeholder="Ex.: Agroindústria • Nutrição Animal"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Status</label>
                    <select
                      value={projectStatus}
                      onChange={(e) => setProjectStatus(e.target.value as "DRAFT" | "PUBLISHED")}
                      className={inputCls}
                    >
                      <option value="DRAFT">Rascunho</option>
                      <option value="PUBLISHED">Publicado</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className={labelCls}>Resumo do Case</label>
                  <textarea
                    rows={3}
                    value={projectSummary}
                    onChange={(e) => setProjectSummary(e.target.value)}
                    placeholder="Descreva os equipamentos instalados e o objetivo do projeto..."
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Descrição Detalhada</label>
                  <div className="mt-1">
                    <RichTextEditor
                      value={projectBodyHtml}
                      onChange={setProjectBodyHtml}
                      placeholder="Detalhes técnicos da instalação e fluxo operacional..."
                      minHeightClass="min-h-[140px]"
                    />
                  </div>
                </div>

                <MediaAssetPicker
                  label="Imagem de Capa do Case"
                  selectedId={projectCoverImageId}
                  mediaList={mediaList}
                  onSelect={setProjectCoverImageId}
                  onUploaded={handleMediaUploaded}
                  onError={setErrorMessage}
                />
              </div>

              <div className="flex items-center justify-between border-t border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-6 py-4">
                <button
                  type="button"
                  onClick={() => setProjectDrawerOpen(false)}
                  className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-4 py-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-md bg-[var(--theme-action,#F58321)] px-6 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--theme-on-action,#241F21)] hover:opacity-90 disabled:opacity-60"
                >
                  {isSaving ? "Salvando..." : "Salvar Projeto / Case"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* SLIDE-OVER DRAWER: BANNER */}
      {bannerDrawerOpen ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-label={editingBannerId ? "Editar Banner" : "Novo Banner"}
        >
          <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-primary,#241F21)] px-6 py-4 text-white">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-action,#F58321)]">
                  Destaques & Avisos do Site
                </p>
                <h2 className="font-display text-2xl font-bold uppercase">
                  {editingBannerId ? `Editar: ${bannerTitle}` : "Novo Banner"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBannerDrawerOpen(false)}
                className="rounded border border-[#3E3739] px-3 py-1.5 text-xs font-semibold text-white hover:border-[var(--theme-action,#F58321)]"
              >
                Fechar ✕
              </button>
            </div>

            <form onSubmit={handleSaveBanner} className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-4 overflow-y-auto p-6">
                <div>
                  <label className={labelCls}>Título / Mensagem do Banner *</label>
                  <input
                    required
                    value={bannerTitle}
                    onChange={(e) => setBannerTitle(e.target.value)}
                    placeholder="Ex.: Condições especiais para linhas completas de moagem"
                    className={inputCls}
                  />
                </div>

                {/* Exibição: Faixa Fixa vs Banner Flutuante */}
                <div className="space-y-3 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-4">
                  <span className={labelCls}>Modo de Exibição</span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setBannerMode("fixed")}
                      className={`rounded-md border px-3 py-2 text-xs font-semibold transition-colors ${
                        bannerMode === "fixed"
                          ? "border-[var(--theme-primary,#241F21)] bg-[var(--theme-primary,#241F21)] text-white"
                          : "border-[var(--theme-outline,#D4D6D9)] bg-white text-[var(--theme-on-surface,#241F21)] hover:border-[var(--theme-action,#F58321)]"
                      }`}
                    >
                      Faixa Fixa na Página
                    </button>
                    <button
                      type="button"
                      onClick={() => setBannerMode("floating")}
                      className={`rounded-md border px-3 py-2 text-xs font-semibold transition-colors ${
                        bannerMode === "floating"
                          ? "border-[var(--theme-action,#F58321)] bg-[var(--theme-action,#F58321)] text-[var(--theme-on-action,#241F21)]"
                          : "border-[var(--theme-outline,#D4D6D9)] bg-white text-[var(--theme-on-surface,#241F21)] hover:border-[var(--theme-action,#F58321)]"
                      }`}
                    >
                      Banner Flutuante
                    </button>
                  </div>

                  {bannerMode === "fixed" ? (
                    <div>
                      <label className={labelCls}>Local Fixo</label>
                      <select
                        value={bannerPlacement}
                        onChange={(e) => setBannerPlacement(e.target.value)}
                        className={inputCls}
                      >
                        <option value="home-top">Topo da Home (home-top)</option>
                        <option value="home-mid">Meio da Home (home-mid)</option>
                        <option value="catalog-top">Topo Catálogo (catalog-top)</option>
                      </select>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <label className={labelCls}>Onde exibir o Banner Flutuante</label>
                        <select
                          value={bannerFloatingScope}
                          onChange={(e) => setBannerFloatingScope(e.target.value as FloatingScope)}
                          className={inputCls}
                        >
                          <option value="all">Em todas as páginas do site</option>
                          <option value="home">Somente na Home (/)</option>
                          <option value="specific">Em uma página específica</option>
                        </select>
                      </div>

                      {bannerFloatingScope === "specific" ? (
                        <div className="space-y-2">
                          <label className={labelCls}>Escolha ou digite a rota da página</label>
                          <select
                            aria-label="Selecionar página existente"
                            value={bannerFloatingPath}
                            onChange={(e) => setBannerFloatingPath(e.target.value)}
                            className={inputCls}
                          >
                            <option value="/equipamentos">Catálogo (/equipamentos)</option>
                            <option value="/projetos">Projetos e Cases (/projetos)</option>
                            <option value="/conteudos">Conteúdos Técnicos (/conteudos)</option>
                            <option value="/contato">Contato e Orçamento (/contato)</option>
                            {availablePages
                              .filter((p) => p.slug !== "home")
                              .map((p) => (
                                <option key={p.slug} value={`/${p.slug}`}>
                                  {p.title} (/{p.slug})
                                </option>
                              ))}
                          </select>
                          <input
                            type="text"
                            value={bannerFloatingPath}
                            onChange={(e) => setBannerFloatingPath(e.target.value)}
                            placeholder="/equipamentos/moinho-de-martelos-mm-500"
                            className={`${inputCls} font-mono`}
                          />
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Ordem</label>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      value={bannerPosition}
                      onChange={(e) => setBannerPosition(Number(e.target.value) || 0)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Status</label>
                    <select
                      value={bannerStatus}
                      onChange={(e) => setBannerStatus(e.target.value as "DRAFT" | "PUBLISHED")}
                      className={inputCls}
                    >
                      <option value="DRAFT">Rascunho</option>
                      <option value="PUBLISHED">Publicado</option>
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Texto do Botão (CTA)</label>
                    <input
                      value={bannerCtaLabel}
                      onChange={(e) => setBannerCtaLabel(e.target.value)}
                      placeholder="Ex.: Solicitar Orçamento"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Link do Botão</label>
                    <input
                      value={bannerCtaHref}
                      onChange={(e) => setBannerCtaHref(e.target.value)}
                      placeholder="/contato"
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Início da Vigência (opcional)</label>
                    <input
                      type="datetime-local"
                      value={bannerStartsAt}
                      onChange={(e) => setBannerStartsAt(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Fim da Vigência (opcional)</label>
                    <input
                      type="datetime-local"
                      value={bannerEndsAt}
                      onChange={(e) => setBannerEndsAt(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>

                <MediaAssetPicker
                  label="Imagem do Banner — Desktop (opcional)"
                  selectedId={bannerDesktopImageId}
                  mediaList={mediaList}
                  onSelect={setBannerDesktopImageId}
                  onUploaded={handleMediaUploaded}
                  onError={setErrorMessage}
                />

                <MediaAssetPicker
                  label="Imagem do Banner — Mobile (opcional)"
                  selectedId={bannerMobileImageId}
                  mediaList={mediaList}
                  onSelect={setBannerMobileImageId}
                  onUploaded={handleMediaUploaded}
                  onError={setErrorMessage}
                />
              </div>

              <div className="flex items-center justify-between border-t border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-6 py-4">
                <button
                  type="button"
                  onClick={() => setBannerDrawerOpen(false)}
                  className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-4 py-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-md bg-[var(--theme-action,#F58321)] px-6 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--theme-on-action,#241F21)] hover:opacity-90 disabled:opacity-60"
                >
                  {isSaving ? "Salvando..." : "Salvar Banner"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* SLIDE-OVER DRAWER: PROMOÇÃO */}
      {promoDrawerOpen ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-label={editingPromoId ? "Editar Promoção" : "Nova Promoção"}
        >
          <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-primary,#241F21)] px-6 py-4 text-white">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-action,#F58321)]">
                  Campanhas Comerciais
                </p>
                <h2 className="font-display text-2xl font-bold uppercase">
                  {editingPromoId ? `Editar: ${promoTitle}` : "Nova Promoção"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPromoDrawerOpen(false)}
                className="rounded border border-[#3E3739] px-3 py-1.5 text-xs font-semibold text-white hover:border-[var(--theme-action,#F58321)]"
              >
                Fechar ✕
              </button>
            </div>

            <form onSubmit={handleSavePromotion} className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-4 overflow-y-auto p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Título da Promoção *</label>
                    <input
                      required
                      value={promoTitle}
                      onChange={(e) => setPromoTitle(e.target.value)}
                      placeholder="Ex.: Condição Especial BNDES / FINAME"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Slug URL (opcional)</label>
                    <input
                      value={promoSlug}
                      onChange={(e) => setPromoSlug(e.target.value)}
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelCls}>Status</label>
                  <select
                    value={promoStatus}
                    onChange={(e) => setPromoStatus(e.target.value as "DRAFT" | "PUBLISHED")}
                    className={inputCls}
                  >
                    <option value="DRAFT">Rascunho</option>
                    <option value="PUBLISHED">Publicado</option>
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Descrição da Campanha</label>
                  <textarea
                    rows={3}
                    value={promoDescription}
                    onChange={(e) => setPromoDescription(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Regras / Condições Comerciais</label>
                  <textarea
                    rows={3}
                    value={promoRules}
                    onChange={(e) => setPromoRules(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Texto do Botão (CTA)</label>
                    <input
                      value={promoCtaLabel}
                      onChange={(e) => setPromoCtaLabel(e.target.value)}
                      placeholder="Ex.: Consultar Condições"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Link do Botão</label>
                    <input
                      value={promoCtaHref}
                      onChange={(e) => setPromoCtaHref(e.target.value)}
                      placeholder="/contato"
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Início da Vigência (opcional)</label>
                    <input
                      type="datetime-local"
                      value={promoStartsAt}
                      onChange={(e) => setPromoStartsAt(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Fim da Vigência (opcional)</label>
                    <input
                      type="datetime-local"
                      value={promoEndsAt}
                      onChange={(e) => setPromoEndsAt(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-6 py-4">
                <button
                  type="button"
                  onClick={() => setPromoDrawerOpen(false)}
                  className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-4 py-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-md bg-[var(--theme-action,#F58321)] px-6 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--theme-on-action,#241F21)] hover:opacity-90 disabled:opacity-60"
                >
                  {isSaving ? "Salvando..." : "Salvar Promoção"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
