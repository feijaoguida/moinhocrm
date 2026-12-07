"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export interface ErrorLogRow {
  id: string;
  level: string;
  source: string;
  code: string | null;
  message: string;
  stack: string | null;
  path: string | null;
  method: string | null;
  statusCode: number | null;
  tenantId: string | null;
  tenant: { id: string; name: string; slug: string } | null;
  occurrences: number;
  metadata: unknown;
  resolvedAt: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
}

export interface ErrorLogsSummaryData {
  total: number;
  openCount: number;
  resolvedCount: number;
  last24hCount: number;
  fatalOpenCount: number;
  retentionDays: number;
  autoRecycleEnabled: boolean;
  maxRows: number;
}

interface LogsListPayload {
  items: ErrorLogRow[];
  total: number;
  sources: string[];
  summary: ErrorLogsSummaryData;
}

const LEVEL_BADGE: Record<string, string> = {
  FATAL: "bg-red-700 text-white",
  ERROR: "bg-red-100 text-red-800 border border-red-200",
  WARN: "bg-amber-100 text-amber-800 border border-amber-200",
};

export function BackofficeErrorLogsManager({ initialData }: { initialData: LogsListPayload }) {
  const router = useRouter();
  const [data, setData] = useState<LogsListPayload>(initialData);
  const [statusFilter, setStatusFilter] = useState<"open" | "resolved" | "all">("open");
  const [levelFilter, setLevelFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [recycling, setRecycling] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function refresh(
    nextStatus = statusFilter,
    nextLevel = levelFilter,
    nextSource = sourceFilter,
    nextSearch = search,
  ) {
    const params = new URLSearchParams();
    params.set("status", nextStatus);
    if (nextLevel) params.set("level", nextLevel);
    if (nextSource) params.set("source", nextSource);
    if (nextSearch.trim()) params.set("search", nextSearch.trim());

    const res = await fetch(`/api/backoffice/logs?${params.toString()}`);
    if (res.ok) {
      const body = (await res.json()) as LogsListPayload;
      setData(body);
    }
    router.refresh();
  }

  async function handleToggleResolved(row: ErrorLogRow) {
    setBusyId(row.id);
    setMessage(null);
    setErrorMessage(null);
    try {
      const nextResolved = !row.resolvedAt;
      const res = await fetch(`/api/backoffice/logs/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resolved: nextResolved }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setErrorMessage(body?.error?.message ?? "Erro ao atualizar status do log.");
        return;
      }
      setMessage(nextResolved ? "Log marcado como resolvido." : "Log reaberto.");
      await refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteOne(id: string) {
    setBusyId(id);
    setMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/backoffice/logs/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setErrorMessage(body?.error?.message ?? "Erro ao excluir log.");
        return;
      }
      setMessage("Registro removido.");
      await refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleRecycle(mode: "retention" | "resolved" | "all") {
    const confirmLabel =
      mode === "all"
        ? "Limpar TODOS os logs de erros do banco?"
        : mode === "resolved"
          ? "Reciclar (excluir) todos os logs já marcados como resolvidos?"
          : `Aplicar política de retenção (${data.summary.retentionDays} dias / máx ${data.summary.maxRows} linhas)?`;
    if (!window.confirm(confirmLabel)) return;

    setRecycling(true);
    setMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/backoffice/logs/recycle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const body = (await res.json().catch(() => null)) as {
        deletedCount?: number;
        remainingCount?: number;
        error?: { message?: string };
      } | null;
      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Erro ao reciclar logs.");
        return;
      }
      setMessage(
        `Reciclagem concluída: ${body?.deletedCount ?? 0} registro(s) removido(s); ${body?.remainingCount ?? 0} restante(s).`,
      );
      await refresh();
    } finally {
      setRecycling(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
            Abertos (Pendentes)
          </p>
          <p className="mt-1 font-display text-3xl font-bold text-[var(--platform-on-surface,#11182E)]">
            {data.summary.openCount}
          </p>
        </div>
        <div className="rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
            Críticos / Erro Abertos
          </p>
          <p className="mt-1 font-display text-3xl font-bold text-red-700">
            {data.summary.fatalOpenCount}
          </p>
        </div>
        <div className="rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
            Últimas 24h
          </p>
          <p className="mt-1 font-display text-3xl font-bold text-[var(--platform-on-surface,#11182E)]">
            {data.summary.last24hCount}
          </p>
        </div>
        <div className="rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
            Resolvidos
          </p>
          <p className="mt-1 font-display text-3xl font-bold text-emerald-700">
            {data.summary.resolvedCount}
          </p>
        </div>
      </div>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-4">
        <div className="text-xs text-[var(--platform-text-secondary,#475569)]">
          <p className="font-semibold text-[var(--platform-on-surface,#11182E)]">
            Reciclagem &amp; Retenção de Logs
          </p>
          <p>
            Política atual: <strong>{data.summary.retentionDays} dias</strong> · Máx.{" "}
            <strong>{data.summary.maxRows}</strong> linhas · Cron automático:{" "}
            <strong>{data.summary.autoRecycleEnabled ? "Ativo" : "Pausado"}</strong> (
            <Link
              href="/backoffice/settings"
              className="text-[var(--platform-action,#2563EB)] underline"
            >
              ajustar
            </Link>
            )
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={recycling}
            onClick={() => void handleRecycle("resolved")}
            className="rounded border border-[var(--platform-outline,#DCE3F1)] px-3 py-1.5 text-xs font-semibold uppercase text-[var(--platform-on-surface,#11182E)] hover:bg-[var(--platform-surface-alt,#F5F7FB)] disabled:opacity-50"
          >
            Limpar resolvidos
          </button>
          <button
            type="button"
            disabled={recycling}
            onClick={() => void handleRecycle("retention")}
            className="rounded border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold uppercase text-amber-900 hover:bg-amber-100 disabled:opacity-50"
          >
            Aplicar retenção
          </button>
          <button
            type="button"
            disabled={recycling}
            onClick={() => void handleRecycle("all")}
            className="rounded border border-red-200 px-3 py-1.5 text-xs font-semibold uppercase text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            Reciclar tudo
          </button>
        </div>
      </section>

      {message ? (
        <p className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {message}
        </p>
      ) : null}
      {errorMessage ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">
          {errorMessage}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-4">
        <select
          value={statusFilter}
          onChange={(e) => {
            const val = e.target.value as "open" | "resolved" | "all";
            setStatusFilter(val);
            void refresh(val, levelFilter, sourceFilter, search);
          }}
          className="rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-white px-3 py-2 text-sm"
        >
          <option value="open">Abertos</option>
          <option value="resolved">Resolvidos</option>
          <option value="all">Todos</option>
        </select>

        <select
          value={levelFilter}
          onChange={(e) => {
            setLevelFilter(e.target.value);
            void refresh(statusFilter, e.target.value, sourceFilter, search);
          }}
          className="rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-white px-3 py-2 text-sm"
        >
          <option value="">Todos os níveis</option>
          <option value="FATAL">FATAL</option>
          <option value="ERROR">ERROR</option>
          <option value="WARN">WARN</option>
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => {
            setSourceFilter(e.target.value);
            void refresh(statusFilter, levelFilter, e.target.value, search);
          }}
          className="rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-white px-3 py-2 text-sm"
        >
          <option value="">Todas as origens</option>
          {data.sources.map((src) => (
            <option key={src} value={src}>
              {src}
            </option>
          ))}
        </select>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por mensagem, rota ou código..."
          className="min-w-[220px] flex-1 rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={() => void refresh()}
          className="rounded-md bg-[var(--platform-primary,#11182E)] px-4 py-2 text-xs font-bold uppercase text-white"
        >
          Filtrar
        </button>
      </div>

      {data.items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--platform-outline,#DCE3F1)] bg-white p-10 text-center text-sm text-[var(--platform-text-secondary,#475569)]">
          Nenhum log encontrado para os filtros atuais.
        </div>
      ) : (
        <div className="space-y-3">
          {data.items.map((row) => {
            const expanded = expandedId === row.id;
            return (
              <article
                key={row.id}
                className="rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-4 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`rounded px-2 py-0.5 font-bold uppercase ${
                          LEVEL_BADGE[row.level] ?? "bg-slate-100 text-slate-800"
                        }`}
                      >
                        {row.level}
                      </span>
                      <span className="rounded bg-[var(--platform-surface-alt,#F5F7FB)] px-2 py-0.5 font-mono font-semibold text-[var(--platform-on-surface,#11182E)]">
                        {row.source}
                      </span>
                      {row.code ? (
                        <span className="font-mono text-[var(--platform-text-secondary,#475569)]">
                          {row.code}
                        </span>
                      ) : null}
                      {row.tenant ? (
                        <Link
                          href={`/backoffice/tenants/${row.tenant.id}`}
                          className="rounded bg-blue-50 px-2 py-0.5 font-mono text-blue-800 underline"
                        >
                          /{row.tenant.slug}
                        </Link>
                      ) : null}
                      <span className="rounded bg-[var(--platform-surface-alt,#F5F7FB)] px-2 py-0.5 font-semibold text-[var(--platform-on-surface,#11182E)]">
                        {row.occurrences}x
                      </span>
                      <span className="text-[var(--platform-text-secondary,#475569)]">
                        Último: {new Date(row.lastSeenAt).toLocaleString("pt-BR")}
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-[var(--platform-on-surface,#11182E)]">
                      {row.message}
                    </p>
                    {row.path ? (
                      <p className="font-mono text-xs text-[var(--platform-text-secondary,#475569)]">
                        {row.method ? `${row.method} ` : ""}
                        {row.path}
                        {row.statusCode ? ` · HTTP ${row.statusCode}` : ""}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : row.id)}
                      className="rounded border border-[var(--platform-outline,#DCE3F1)] px-2.5 py-1 text-xs font-semibold text-[var(--platform-on-surface,#11182E)] hover:bg-[var(--platform-surface-alt,#F5F7FB)]"
                    >
                      {expanded ? "Ocultar detalhes" : "Stack / Meta"}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === row.id}
                      onClick={() => void handleToggleResolved(row)}
                      className={`rounded px-2.5 py-1 text-xs font-bold uppercase ${
                        row.resolvedAt
                          ? "border border-[var(--platform-outline,#DCE3F1)] text-[var(--platform-on-surface,#11182E)] hover:bg-[var(--platform-surface-alt,#F5F7FB)]"
                          : "bg-emerald-600 text-white hover:bg-emerald-700"
                      }`}
                    >
                      {row.resolvedAt ? "Reabrir" : "Resolver"}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === row.id}
                      onClick={() => void handleDeleteOne(row.id)}
                      className="rounded border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      Excluir
                    </button>
                  </div>
                </div>

                {expanded ? (
                  <div className="mt-3 space-y-2 border-t border-[var(--platform-outline,#DCE3F1)] pt-3">
                    {row.stack ? (
                      <pre className="max-h-60 overflow-auto rounded bg-[var(--platform-primary,#11182E)] p-3 font-mono text-[11px] text-white/90">
                        {row.stack}
                      </pre>
                    ) : (
                      <p className="text-xs text-[var(--platform-text-secondary,#475569)]">
                        Sem stack trace capturada.
                      </p>
                    )}
                    {row.metadata ? (
                      <pre className="max-h-40 overflow-auto rounded border border-[var(--platform-outline,#DCE3F1)] bg-[var(--platform-surface-alt,#F5F7FB)] p-3 font-mono text-[11px] text-[var(--platform-on-surface,#11182E)]">
                        {JSON.stringify(row.metadata, null, 2)}
                      </pre>
                    ) : null}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
