"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { adminFetch, extractAdminBasePathFromPathname, withTenantApiPath } from "@/lib/admin/paths";

export interface MediaAssetItem {
  id: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  altText: string | null;
  visibility?: string;
}

export interface MediaPresetOption {
  label: string;
  url: string;
}

export function MediaPickerModal(props: {
  open: boolean;
  onClose: () => void;
  mode?: "single" | "multiple";
  acceptType?: "image" | "pdf" | "all";
  selectedIds?: string[];
  onSelectAssets: (assets: MediaAssetItem[]) => void;
  presets?: readonly MediaPresetOption[];
  onSelectPresetUrl?: (url: string, label: string) => void;
  title?: string;
}) {
  if (!props.open) return null;
  return <MediaPickerModalContent {...props} />;
}

function MediaPickerModalContent({
  onClose,
  mode = "single",
  acceptType = "image",
  selectedIds = [],
  onSelectAssets,
  presets,
  onSelectPresetUrl,
  title = "Selecionar da Biblioteca de Mídia",
}: {
  open: boolean;
  onClose: () => void;
  mode?: "single" | "multiple";
  acceptType?: "image" | "pdf" | "all";
  selectedIds?: string[];
  onSelectAssets: (assets: MediaAssetItem[]) => void;
  presets?: readonly MediaPresetOption[];
  onSelectPresetUrl?: (url: string, label: string) => void;
  title?: string;
}) {
  const [tab, setTab] = useState<"library" | "presets">("library");
  const [assets, setAssets] = useState<MediaAssetItem[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"image" | "pdf" | "all">(acceptType);
  const [pickedIds, setPickedIds] = useState<string[]>(selectedIds);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const basePath = extractAdminBasePathFromPathname(usePathname());

  useEffect(() => {
    let active = true;
    async function load() {
      const params = new URLSearchParams({
        limit: "100",
        type: typeFilter,
        visibility: "PUBLIC",
      });
      if (search.trim()) {
        params.set("search", search.trim());
      }
      const res = await adminFetch(`/api/admin/media?${params.toString()}`);
      if (res.ok && active) {
        const data = (await res.json()) as { assets: MediaAssetItem[] };
        setAssets(data.assets);
      }
      if (active) setIsLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, [search, typeFilter]);

  async function handleQuickUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setErrorMessage(null);
    setIsUploading(true);
    try {
      const uploaded: MediaAssetItem[] = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("altText", file.name.replace(/\.[^.]+$/, ""));
        const res = await adminFetch("/api/admin/media", {
          method: "POST",
          body: formData,
        });
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          setErrorMessage(body?.error?.message ?? `Erro ao enviar "${file.name}".`);
          continue;
        }
        const data = (await res.json()) as { asset: MediaAssetItem };
        uploaded.push(data.asset);
      }
      if (uploaded.length > 0) {
        setAssets((prev) => [
          ...uploaded,
          ...prev.filter((a) => !uploaded.some((u) => u.id === a.id)),
        ]);
        if (mode === "single") {
          onSelectAssets([uploaded[0]]);
          onClose();
        } else {
          setPickedIds((prev) => Array.from(new Set([...prev, ...uploaded.map((u) => u.id)])));
        }
      }
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  }

  function togglePick(asset: MediaAssetItem) {
    if (mode === "single") {
      onSelectAssets([asset]);
      onClose();
      return;
    }
    setPickedIds((prev) =>
      prev.includes(asset.id) ? prev.filter((id) => id !== asset.id) : [...prev, asset.id],
    );
  }

  function confirmMultiple() {
    const selected = assets.filter((a) => pickedIds.includes(a.id));
    onSelectAssets(selected);
    onClose();
  }

  const acceptAttr =
    acceptType === "pdf"
      ? ".pdf"
      : acceptType === "image"
        ? ".jpg,.jpeg,.png,.webp"
        : ".jpg,.jpeg,.png,.webp,.pdf";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-primary,#241F21)] px-6 py-4 text-white">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-action,#F58321)]">
              Biblioteca de Mídia
            </p>
            <h2 className="font-display text-xl font-bold uppercase">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#3E3739] px-3 py-1.5 text-xs font-semibold text-white hover:border-[var(--theme-action,#F58321)]"
          >
            Fechar ✕
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-6 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("library")}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                tab === "library"
                  ? "bg-[var(--theme-primary,#241F21)] text-white"
                  : "bg-white text-[var(--theme-text-secondary,#5C5C5C)]"
              }`}
            >
              Mídias do Tenant
            </button>
            {presets && presets.length > 0 && onSelectPresetUrl ? (
              <button
                type="button"
                onClick={() => setTab("presets")}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  tab === "presets"
                    ? "bg-[var(--theme-primary,#241F21)] text-white"
                    : "bg-white text-[var(--theme-text-secondary,#5C5C5C)]"
                }`}
              >
                Atalhos do Tema ({presets.length})
              </button>
            ) : null}
          </div>

          {tab === "library" ? (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar arquivo ou alt text..."
                className="w-48 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-1.5 text-xs text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
              />
              {acceptType === "all" ? (
                <select
                  aria-label="Filtrar tipo de mídia"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as "image" | "pdf" | "all")}
                  className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-2.5 py-1.5 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
                >
                  <option value="all">Todos</option>
                  <option value="image">Imagens</option>
                  <option value="pdf">PDFs</option>
                </select>
              ) : null}
              <label className="cursor-pointer rounded-md bg-[var(--theme-action,#F58321)] px-3 py-1.5 text-xs font-bold uppercase text-[var(--theme-on-action,#241F21)] hover:opacity-90">
                {isUploading ? "Enviando..." : "+ Enviar arquivo"}
                <input
                  type="file"
                  accept={acceptAttr}
                  multiple={mode === "multiple"}
                  disabled={isUploading}
                  onChange={handleQuickUpload}
                  className="sr-only"
                />
              </label>
            </div>
          ) : null}
        </div>

        {errorMessage ? (
          <p
            role="alert"
            className="mx-6 mt-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
          >
            {errorMessage}
          </p>
        ) : null}

        <div className="flex-1 overflow-y-auto p-6">
          {tab === "presets" && presets && onSelectPresetUrl ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {presets.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => {
                    onSelectPresetUrl(preset.url, preset.label);
                    onClose();
                  }}
                  className="overflow-hidden rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white text-left transition-all hover:border-[var(--theme-action,#F58321)] hover:shadow-xs"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preset.url} alt={preset.label} className="h-24 w-full object-cover" />
                  <p className="truncate px-2.5 py-1.5 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]">
                    {preset.label}
                  </p>
                </button>
              ))}
            </div>
          ) : isLoading ? (
            <p className="py-12 text-center text-sm text-[var(--theme-text-secondary,#5C5C5C)]">
              Carregando mídias...
            </p>
          ) : assets.length === 0 ? (
            <p className="py-12 text-center text-sm text-[var(--theme-text-secondary,#5C5C5C)]">
              Nenhum arquivo encontrado. Envie uma nova mídia pelo botão acima.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {assets.map((asset) => {
                const isSelected = pickedIds.includes(asset.id);
                const isImage = asset.mimeType.startsWith("image/");
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => togglePick(asset)}
                    className={`group flex flex-col overflow-hidden rounded-md border bg-white text-left transition-all ${
                      isSelected
                        ? "border-2 border-[var(--theme-action,#F58321)] ring-2 ring-[#F58321]/30"
                        : "border-[var(--theme-outline,#D4D6D9)] hover:border-[var(--theme-action,#F58321)]"
                    }`}
                  >
                    <div className="relative flex h-28 w-full items-center justify-center overflow-hidden bg-[var(--theme-primary,#241F21)]">
                      {isImage ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={withTenantApiPath(basePath, `/api/media/${asset.id}`)}
                          alt={asset.altText ?? asset.originalFilename}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <span className="rounded bg-white/10 px-2.5 py-1 text-xs font-bold uppercase text-white">
                          PDF
                        </span>
                      )}
                      {isSelected ? (
                        <span className="absolute right-2 top-2 rounded-full bg-[var(--theme-action,#F58321)] px-2 py-0.5 text-[10px] font-bold text-[var(--theme-on-action,#241F21)]">
                          ✓
                        </span>
                      ) : null}
                    </div>
                    <div className="space-y-0.5 p-2">
                      <p className="truncate text-xs font-semibold text-[var(--theme-on-surface,#241F21)]">
                        {asset.originalFilename}
                      </p>
                      <p className="truncate text-[11px] text-[var(--theme-text-secondary,#5C5C5C)]">
                        {Math.ceil(asset.sizeBytes / 1024)} KB · {asset.altText || "Sem alt text"}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {mode === "multiple" && tab === "library" ? (
          <div className="flex items-center justify-between border-t border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-6 py-3">
            <span className="text-xs font-semibold text-[var(--theme-text-secondary,#5C5C5C)]">
              {pickedIds.length} arquivo(s) selecionado(s)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-4 py-1.5 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmMultiple}
                className="rounded-md bg-[var(--theme-action,#F58321)] px-5 py-1.5 text-xs font-bold uppercase text-[var(--theme-on-action,#241F21)] hover:opacity-90"
              >
                Confirmar seleção
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
