"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { adminFetch, extractAdminBasePathFromPathname, withTenantApiPath } from "@/lib/admin/paths";

export interface MediaRow {
  id: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  altText: string | null;
  visibility: string;
}

export function MediaManager({ initialAssets }: { initialAssets: MediaRow[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const basePath = extractAdminBasePathFromPathname(pathname);
  const [assets, setAssets] = useState<MediaRow[]>(initialAssets);
  const [nextCursor, setNextCursor] = useState<string | null>(
    initialAssets.length >= 50 ? (initialAssets[initialAssets.length - 1]?.id ?? null) : null,
  );
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "image" | "pdf">("all");
  const [altText, setAltText] = useState("");
  const [uploadVisibility, setUploadVisibility] = useState<"PUBLIC" | "PRIVATE">("PUBLIC");
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const [editingAltId, setEditingAltId] = useState<string | null>(null);
  const [editingAltValue, setEditingAltValue] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function refreshList() {
    const res = await adminFetch("/api/admin/media?limit=50");
    if (res.ok) {
      const data = (await res.json()) as { assets: MediaRow[]; nextCursor?: string | null };
      setAssets(data.assets);
      setNextCursor(data.nextCursor ?? null);
    }
    router.refresh();
  }

  async function handleLoadMore() {
    if (!nextCursor) return;
    setIsLoadingMore(true);
    try {
      const res = await adminFetch(
        `/api/admin/media?limit=50&cursor=${encodeURIComponent(nextCursor)}`,
      );
      if (res.ok) {
        const data = (await res.json()) as { assets: MediaRow[]; nextCursor?: string | null };
        setAssets((prev) => [...prev, ...data.assets]);
        setNextCursor(data.nextCursor ?? null);
      }
    } finally {
      setIsLoadingMore(false);
    }
  }

  async function uploadFiles(files: File[]) {
    if (files.length === 0) return;
    setErrorMessage(null);
    setMessage(null);
    setIsUploading(true);
    let successCount = 0;
    const errors: string[] = [];

    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        const resolvedAlt =
          files.length === 1 && altText.trim() ? altText.trim() : file.name.replace(/\.[^.]+$/, "");
        if (resolvedAlt) {
          formData.append("altText", resolvedAlt);
        }
        formData.append("visibility", uploadVisibility);

        const res = await adminFetch("/api/admin/media", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as {
            error?: { message?: string };
          } | null;
          errors.push(`${file.name}: ${body?.error?.message ?? "erro no upload"}`);
        } else {
          successCount += 1;
        }
      }

      if (successCount > 0) {
        setAltText("");
        setMessage(`${successCount} arquivo(s) enviado(s) com sucesso.`);
        await refreshList();
      }
      if (errors.length > 0) {
        setErrorMessage(errors.join(" | "));
      }
    } finally {
      setIsUploading(false);
    }
  }

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    void uploadFiles(files);
    e.target.value = "";
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDraggingOver(false);
    const files = Array.from(e.dataTransfer.files ?? []);
    void uploadFiles(files);
  }

  async function handleSaveAlt(id: string) {
    setErrorMessage(null);
    const res = await adminFetch(`/api/admin/media/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ altText: editingAltValue.trim() || null }),
    });
    if (!res.ok) {
      setErrorMessage("Não foi possível atualizar o texto alternativo.");
      return;
    }
    setEditingAltId(null);
    setMessage("Texto alternativo atualizado.");
    await refreshList();
  }

  async function handleToggleVisibility(asset: MediaRow) {
    setErrorMessage(null);
    const nextVis = asset.visibility === "PRIVATE" ? "PUBLIC" : "PRIVATE";
    const res = await adminFetch(`/api/admin/media/${asset.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visibility: nextVis }),
    });
    if (!res.ok) {
      setErrorMessage("Não foi possível alterar a visibilidade da mídia.");
      return;
    }
    setMessage(
      nextVis === "PRIVATE" ? "Mídia marcada como privada." : "Mídia marcada como pública.",
    );
    await refreshList();
  }

  async function handleCopyUrl(id: string) {
    const url = withTenantApiPath(basePath, `/api/media/${id}`);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      setErrorMessage(`URL do arquivo: ${url}`);
    }
  }

  async function handleDelete(asset: MediaRow) {
    setErrorMessage(null);
    let warning = "";
    try {
      const usageRes = await adminFetch(`/api/admin/media/${asset.id}/usage`);
      if (usageRes.ok) {
        const { usage } = (await usageRes.json()) as {
          usage?: { totalReferences?: number };
        };
        if (usage?.totalReferences && usage.totalReferences > 0) {
          warning = `\n\nATENÇÃO: Esta mídia está referenciada em ${usage.totalReferences} item(ns) (produtos, artigos, banners, cases ou logotipo).`;
        }
      }
    } catch {
      // ignore usage lookup error and proceed to standard confirm
    }
    if (!window.confirm(`Deseja excluir "${asset.originalFilename}" permanentemente?${warning}`)) {
      return;
    }
    const res = await adminFetch(`/api/admin/media/${asset.id}`, { method: "DELETE" });
    if (!res.ok) {
      setErrorMessage("Erro ao excluir mídia.");
      return;
    }
    setMessage("Mídia removida.");
    await refreshList();
  }

  const filteredAssets = assets.filter((asset) => {
    if (typeFilter === "image" && !asset.mimeType.startsWith("image/")) return false;
    if (typeFilter === "pdf" && asset.mimeType !== "application/pdf") return false;
    if (search.trim()) {
      const term = search.toLowerCase();
      return (
        asset.originalFilename.toLowerCase().includes(term) ||
        (asset.altText ?? "").toLowerCase().includes(term)
      );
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

      {/* Drag-and-drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingOver(true);
        }}
        onDragLeave={() => setIsDraggingOver(false)}
        onDrop={handleDrop}
        className={`rounded-lg border-2 border-dashed p-6 transition-colors ${
          isDraggingOver
            ? "border-[var(--theme-action,#F58321)] bg-[var(--theme-action,#F58321)]/10"
            : "border-[var(--theme-outline,#D4D6D9)] bg-white hover:border-[var(--theme-action,#F58321)]/70"
        }`}
      >
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
              Enviar arquivos (JPEG, PNG, WebP ou PDF)
            </h2>
            <p className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
              Arraste um ou mais arquivos para esta área ou selecione no computador.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              aria-label="Texto alternativo padrão para envio único"
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              placeholder="Alt text (opcional p/ envio único)"
              className="w-60 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-3 py-2 text-xs text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:bg-white focus:outline-none"
            />
            <select
              aria-label="Visibilidade do arquivo enviado"
              value={uploadVisibility}
              onChange={(e) => setUploadVisibility(e.target.value as "PUBLIC" | "PRIVATE")}
              className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-2.5 py-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
            >
              <option value="PUBLIC">Visibilidade: Pública</option>
              <option value="PRIVATE">Visibilidade: Privada</option>
            </select>
            <label className="cursor-pointer rounded-md bg-[var(--theme-action,#F58321)] px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--theme-on-action,#241F21)] hover:opacity-90">
              {isUploading ? "Enviando..." : "+ Selecionar arquivos"}
              <input
                type="file"
                multiple
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                disabled={isUploading}
                onChange={handleFileInput}
                className="sr-only"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Filter & View Mode Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "all", label: `Todos (${assets.length})` },
              {
                key: "image",
                label: `Imagens (${assets.filter((a) => a.mimeType.startsWith("image/")).length})`,
              },
              {
                key: "pdf",
                label: `PDFs (${assets.filter((a) => a.mimeType === "application/pdf").length})`,
              },
            ] as const
          ).map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={() => setTypeFilter(pill.key)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                typeFilter === pill.key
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
            placeholder="Buscar arquivo ou alt text..."
            className="w-56 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-3 py-1.5 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:bg-white focus:outline-none"
          />
          <div className="inline-flex rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`rounded px-3 py-1 text-xs font-semibold ${
                viewMode === "grid"
                  ? "bg-[var(--theme-primary,#241F21)] text-white"
                  : "text-[var(--theme-text-secondary,#5C5C5C)]"
              }`}
            >
              Grade
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`rounded px-3 py-1 text-xs font-semibold ${
                viewMode === "list"
                  ? "bg-[var(--theme-primary,#241F21)] text-white"
                  : "text-[var(--theme-text-secondary,#5C5C5C)]"
              }`}
            >
              Lista
            </button>
          </div>
        </div>
      </div>

      {/* Content Display */}
      {filteredAssets.length === 0 ? (
        <div className="rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-10 text-center text-sm text-[var(--theme-text-secondary,#5C5C5C)]">
          Nenhuma mídia encontrada para este filtro.
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filteredAssets.map((asset) => {
            const isImage = asset.mimeType.startsWith("image/");
            const isEditingAlt = editingAltId === asset.id;
            return (
              <article
                key={asset.id}
                className="flex flex-col overflow-hidden rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white"
              >
                <a
                  href={withTenantApiPath(basePath, `/api/media/${asset.id}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-40 items-center justify-center overflow-hidden bg-[var(--theme-primary,#241F21)]"
                >
                  {isImage ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={withTenantApiPath(basePath, `/api/media/${asset.id}`)}
                      alt={asset.altText ?? asset.originalFilename}
                      className="h-full w-full object-cover transition-transform hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <span className="rounded bg-white/10 px-3 py-1.5 text-sm font-bold uppercase text-white">
                      PDF · {Math.ceil(asset.sizeBytes / 1024)} KB
                    </span>
                  )}
                </a>

                <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                  <div className="space-y-1.5">
                    <p
                      className="truncate text-xs font-bold text-[var(--theme-on-surface,#241F21)]"
                      title={asset.originalFilename}
                    >
                      {asset.originalFilename}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] text-[var(--theme-text-secondary,#5C5C5C)]">
                        {asset.mimeType} · {Math.ceil(asset.sizeBytes / 1024)} KB
                      </p>
                      <button
                        type="button"
                        onClick={() => handleToggleVisibility(asset)}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          asset.visibility === "PRIVATE"
                            ? "bg-amber-100 text-amber-900 hover:bg-amber-200"
                            : "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                        }`}
                      >
                        {asset.visibility === "PRIVATE" ? "Privada" : "Pública"}
                      </button>
                    </div>

                    {isEditingAlt ? (
                      <div className="space-y-1.5 pt-1">
                        <input
                          value={editingAltValue}
                          onChange={(e) => setEditingAltValue(e.target.value)}
                          placeholder="Descrição acessível (alt text)"
                          className="w-full rounded border border-[var(--theme-outline,#D4D6D9)] px-2 py-1 text-xs text-[var(--theme-on-surface,#241F21)]"
                        />
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSaveAlt(asset.id)}
                            className="rounded bg-[var(--theme-action,#F58321)] px-2.5 py-1 text-[11px] font-bold text-[var(--theme-on-action,#241F21)]"
                          >
                            Salvar
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingAltId(null)}
                            className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2 py-1 text-[11px] text-[var(--theme-text-secondary,#5C5C5C)]"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2 pt-0.5">
                        <p className="line-clamp-2 text-[11px] text-[var(--theme-text-secondary,#5C5C5C)]">
                          <strong className="text-[var(--theme-on-surface,#241F21)]">Alt:</strong>{" "}
                          {asset.altText || "Não definido"}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAltId(asset.id);
                            setEditingAltValue(asset.altText ?? "");
                          }}
                          className="shrink-0 text-[11px] font-semibold text-[var(--theme-action,#A34C00)] hover:underline"
                        >
                          Editar
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-1.5 border-t border-[var(--theme-outline,#D4D6D9)] pt-2.5">
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(asset.id)}
                      className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2.5 py-1 text-[11px] font-semibold text-[var(--theme-on-surface,#241F21)] hover:border-[var(--theme-action,#F58321)]"
                    >
                      {copiedId === asset.id ? "Copiado ✓" : "Copiar URL"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(asset)}
                      className="rounded border border-red-200 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50"
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)]">
              <tr>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                  Arquivo
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                  Tipo / Tamanho
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                  Alt text
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--theme-outline,#D4D6D9)]">
              {filteredAssets.map((asset) => {
                const isImage = asset.mimeType.startsWith("image/");
                const isEditingAlt = editingAltId === asset.id;
                return (
                  <tr key={asset.id} className="hover:bg-[var(--theme-surface-alt,#F2F3F4)]/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-12 shrink-0 items-center justify-center overflow-hidden rounded bg-[var(--theme-primary,#241F21)]">
                          {isImage ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={withTenantApiPath(basePath, `/api/media/${asset.id}`)}
                              alt={asset.altText ?? asset.originalFilename}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="text-[10px] font-bold text-white">PDF</span>
                          )}
                        </div>
                        <a
                          href={withTenantApiPath(basePath, `/api/media/${asset.id}`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-[var(--theme-action,#A34C00)] underline hover:text-[var(--theme-on-surface,#241F21)]"
                        >
                          {asset.originalFilename}
                        </a>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--theme-text-secondary,#5C5C5C)] tabular-nums">
                      {asset.mimeType} · {Math.ceil(asset.sizeBytes / 1024)} KB
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                      {isEditingAlt ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            value={editingAltValue}
                            onChange={(e) => setEditingAltValue(e.target.value)}
                            className="w-48 rounded border border-[var(--theme-outline,#D4D6D9)] px-2 py-1 text-xs text-[var(--theme-on-surface,#241F21)]"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveAlt(asset.id)}
                            className="rounded bg-[var(--theme-action,#F58321)] px-2 py-1 text-xs font-bold text-[var(--theme-on-action,#241F21)]"
                          >
                            Salvar
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingAltId(null)}
                            className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2 py-1 text-xs"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span>{asset.altText || "—"}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAltId(asset.id);
                              setEditingAltValue(asset.altText ?? "");
                            }}
                            className="text-[11px] font-semibold text-[var(--theme-action,#A34C00)] hover:underline"
                          >
                            Editar
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyUrl(asset.id)}
                          className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2.5 py-1 text-xs font-medium text-[var(--theme-on-surface,#241F21)] hover:border-[var(--theme-action,#F58321)]"
                        >
                          {copiedId === asset.id ? "Copiado ✓" : "Copiar URL"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(asset)}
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
        </div>
      )}

      {nextCursor ? (
        <div className="text-center">
          <button
            type="button"
            disabled={isLoadingMore}
            onClick={() => void handleLoadMore()}
            className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-5 py-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] hover:border-[var(--theme-action,#F58321)] disabled:opacity-60"
          >
            {isLoadingMore ? "Carregando..." : "Carregar mais mídias"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
