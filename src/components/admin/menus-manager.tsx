"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminFetch } from "@/lib/admin/paths";

export interface MenuData {
  id: string;
  key: string;
  name: string;
  items: {
    id?: string;
    parentId?: string | null;
    parentIndex?: number | null;
    label: string;
    href: string;
    openInNewTab: boolean;
  }[];
}

export interface AvailableRouteOption {
  title: string;
  href: string;
}

const FIXED_ROUTES: readonly AvailableRouteOption[] = [
  { title: "Início (Home)", href: "/" },
  { title: "Equipamentos (Catálogo)", href: "/equipamentos" },
  { title: "Projetos / Cases", href: "/projetos" },
  { title: "Conteúdos / Artigos", href: "/conteudos" },
  { title: "Contato / Orçamento", href: "/contato" },
];

type MenuKey = "header" | "footer";

export function MenusManager({
  initialMenus,
  availablePages = [],
}: {
  initialMenus: MenuData[];
  availablePages?: AvailableRouteOption[];
}) {
  const router = useRouter();
  const [menusMap, setMenusMap] = useState<
    Record<MenuKey, { name: string; items: MenuData["items"] }>
  >(() => {
    const hydrate = (items?: MenuData["items"]) => {
      const list = items ?? [];
      const idxById = new Map<string, number>();
      list.forEach((it, i) => {
        if (it.id) idxById.set(it.id, i);
      });
      return list.map((it) => ({
        ...it,
        parentIndex:
          it.parentIndex !== undefined
            ? it.parentIndex
            : it.parentId && idxById.has(it.parentId)
              ? idxById.get(it.parentId)!
              : null,
      }));
    };
    const header = initialMenus.find((m) => m.key === "header");
    const footer = initialMenus.find((m) => m.key === "footer");
    return {
      header: {
        name: header?.name ?? "Navegação Principal",
        items: header
          ? hydrate(header.items)
          : [{ label: "Início", href: "/", openInNewTab: false, parentIndex: null }],
      },
      footer: {
        name: footer?.name ?? "Navegação do Rodapé",
        items: footer
          ? hydrate(footer.items)
          : [
              { label: "Início", href: "/", openInNewTab: false, parentIndex: null },
              {
                label: "Equipamentos",
                href: "/equipamentos",
                openInNewTab: false,
                parentIndex: null,
              },
              { label: "Contato", href: "/contato", openInNewTab: false, parentIndex: null },
            ],
      },
    };
  });

  const [activeKey, setActiveKey] = useState<MenuKey>("header");
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const current = menusMap[activeKey];

  const routeOptions = Array.from(
    new Map([...FIXED_ROUTES, ...availablePages].map((r) => [r.href, r])).values(),
  );

  function updateCurrent(patch: Partial<{ name: string; items: MenuData["items"] }>) {
    setMenusMap((prev) => ({
      ...prev,
      [activeKey]: { ...prev[activeKey], ...patch },
    }));
  }

  function addItem() {
    updateCurrent({
      items: [...current.items, { label: "", href: "/", openInNewTab: false, parentIndex: null }],
    });
  }

  function removeItem(index: number) {
    updateCurrent({
      items: current.items
        .filter((_, i) => i !== index)
        .map((it) => ({
          ...it,
          parentIndex:
            it.parentIndex === index
              ? null
              : it.parentIndex !== null && it.parentIndex !== undefined && it.parentIndex > index
                ? it.parentIndex - 1
                : it.parentIndex,
        })),
    });
  }

  function updateItem(
    index: number,
    patch: Partial<{
      label: string;
      href: string;
      openInNewTab: boolean;
      parentIndex: number | null;
    }>,
  ) {
    updateCurrent({
      items: current.items.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    });
  }

  function moveItem(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= current.items.length) return;
    const next = [...current.items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    updateCurrent({ items: next });
  }

  function handleDrop(targetIndex: number) {
    if (draggingIdx === null || draggingIdx === targetIndex) {
      setDraggingIdx(null);
      return;
    }
    const next = [...current.items];
    const [moved] = next.splice(draggingIdx, 1);
    next.splice(targetIndex, 0, moved);
    updateCurrent({ items: next });
    setDraggingIdx(null);
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);
    setIsSaving(true);
    try {
      const res = await adminFetch("/api/admin/menus", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: activeKey, name: current.name, items: current.items }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setErrorMessage(body?.error?.message ?? "Erro ao salvar menu.");
        return;
      }
      setStatusMessage(
        activeKey === "header"
          ? "Menu do Cabeçalho salvo com sucesso."
          : "Menu do Rodapé salvo com sucesso.",
      );
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="space-y-6 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-6"
    >
      {/* Tabs Header vs Footer */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--theme-outline,#D4D6D9)] pb-4">
        {(
          [
            { key: "header", label: `Cabeçalho (header · ${menusMap.header.items.length})` },
            { key: "footer", label: `Rodapé (footer · ${menusMap.footer.items.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setActiveKey(tab.key);
              setStatusMessage(null);
              setErrorMessage(null);
            }}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              activeKey === tab.key
                ? "bg-[var(--theme-primary,#241F21)] text-white"
                : "bg-[var(--theme-surface-alt,#F2F3F4)] text-[var(--theme-text-secondary,#5C5C5C)] hover:text-[var(--theme-on-surface,#241F21)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div>
        <label
          htmlFor="menu-name"
          className="block text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)]"
        >
          Nome do menu (chave: {activeKey})
        </label>
        <input
          id="menu-name"
          required
          value={current.name}
          onChange={(e) => updateCurrent({ name: e.target.value })}
          className="mt-1 w-full max-w-md rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
              Itens de navegação ({current.items.length})
            </h2>
            <p className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
              Arraste por ⋮⋮ ou use ↑/↓ para reordenar. Escolha uma página interna ou informe URL
              externa.
            </p>
          </div>
          <button
            type="button"
            onClick={addItem}
            className="rounded-md border border-[var(--theme-action,#F58321)] bg-[var(--theme-action,#F58321)]/15 px-3 py-1.5 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-action,#F58321)]/25"
          >
            + Adicionar item
          </button>
        </div>

        <div className="space-y-2.5">
          {current.items.map((item, index) => (
            <div
              key={index}
              draggable
              onDragStart={() => setDraggingIdx(index)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(index)}
              onDragEnd={() => setDraggingIdx(null)}
              className="space-y-2 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-3"
            >
              <div className="grid gap-2.5 sm:grid-cols-[auto_1fr_1fr_1fr_auto]">
                <div className="flex items-center gap-1">
                  <span
                    className="cursor-grab rounded bg-white px-1.5 py-1 text-xs font-bold text-[var(--theme-text-secondary,#5C5C5C)]"
                    title="Arrastar para reordenar"
                  >
                    ⋮⋮
                  </span>
                  <button
                    type="button"
                    onClick={() => moveItem(index, -1)}
                    disabled={index === 0}
                    aria-label="Mover item para cima"
                    className="rounded border border-[var(--theme-outline,#D4D6D9)] bg-white px-2 py-1 text-xs font-semibold disabled:opacity-40"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(index, 1)}
                    disabled={index === current.items.length - 1}
                    aria-label="Mover item para baixo"
                    className="rounded border border-[var(--theme-outline,#D4D6D9)] bg-white px-2 py-1 text-xs font-semibold disabled:opacity-40"
                  >
                    ↓
                  </button>
                </div>

                <input
                  aria-label={`Rótulo do item ${index + 1}`}
                  required
                  placeholder="Rótulo"
                  value={item.label}
                  onChange={(e) => updateItem(index, { label: e.target.value })}
                  className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-1.5 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
                />

                <select
                  aria-label={`Selecionar página interna para item ${index + 1}`}
                  value={routeOptions.some((r) => r.href === item.href) ? item.href : ""}
                  onChange={(e) => {
                    const chosenHref = e.target.value;
                    if (!chosenHref) return;
                    const matched = routeOptions.find((r) => r.href === chosenHref);
                    updateItem(index, {
                      href: chosenHref,
                      label: item.label.trim() ? item.label : (matched?.title ?? ""),
                    });
                  }}
                  className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--theme-on-surface,#241F21)]"
                >
                  <option value="">Escolher página/rota...</option>
                  {routeOptions.map((route) => (
                    <option key={route.href} value={route.href}>
                      {route.title} ({route.href})
                    </option>
                  ))}
                </select>

                <input
                  aria-label={`Destino do item ${index + 1}`}
                  required
                  placeholder="/caminho ou https://..."
                  value={item.href}
                  onChange={(e) => updateItem(index, { href: e.target.value })}
                  className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-1.5 font-mono text-xs text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
                />

                <button
                  type="button"
                  onClick={() => removeItem(index)}
                  className="rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  Remover
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-4 pl-1">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--theme-on-surface,#241F21)]">
                  <input
                    type="checkbox"
                    checked={item.openInNewTab}
                    onChange={(e) => updateItem(index, { openInNewTab: e.target.checked })}
                  />
                  <span>Abrir em nova aba (recomendado para links externos)</span>
                </label>

                {activeKey === "header" ? (
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--theme-text-secondary,#5C5C5C)]">
                    <span>Nível:</span>
                    <select
                      aria-label={`Item pai do item ${index + 1}`}
                      value={
                        item.parentIndex !== null && item.parentIndex !== undefined
                          ? String(item.parentIndex)
                          : ""
                      }
                      onChange={(e) =>
                        updateItem(index, {
                          parentIndex: e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                      className="rounded border border-[var(--theme-outline,#D4D6D9)] bg-white px-2 py-0.5 text-xs text-[var(--theme-on-surface,#241F21)]"
                    >
                      <option value="">Item principal (raiz)</option>
                      {current.items.map((candidate, cIdx) =>
                        cIdx !== index &&
                        (candidate.parentIndex === null || candidate.parentIndex === undefined) ? (
                          <option key={cIdx} value={String(cIdx)}>
                            Submenu de: {candidate.label || `Item #${cIdx + 1}`}
                          </option>
                        ) : null,
                      )}
                    </select>
                  </label>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>

      {errorMessage ? (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
        >
          {errorMessage}
        </p>
      ) : null}

      {statusMessage ? (
        <p
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800"
        >
          {statusMessage}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isSaving}
        className="rounded-md bg-[var(--theme-action,#F58321)] px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--theme-on-action,#241F21)] hover:opacity-90 disabled:opacity-60"
      >
        {isSaving ? "Salvando..." : `Salvar menu (${activeKey})`}
      </button>
    </form>
  );
}
