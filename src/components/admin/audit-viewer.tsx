"use client";

import { useState } from "react";
import { adminFetch } from "@/lib/admin/paths";

export interface AuditLogRow {
  id: string;
  action: string;
  resource: string;
  resourceId: string | null;
  metadata: unknown;
  ipAddress: string | null;
  createdAt: string;
  actorUser: {
    id: string;
    name: string;
    email: string;
  } | null;
}

export function AuditViewer({ initialLogs }: { initialLogs: AuditLogRow[] }) {
  const [logs, setLogs] = useState<AuditLogRow[]>(initialLogs);
  const [nextCursor, setNextCursor] = useState<string | null>(
    initialLogs.length >= 60 ? (initialLogs[initialLogs.length - 1]?.id ?? null) : null,
  );
  const [action, setAction] = useState("");
  const [resource, setResource] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(false);

  async function fetchLogs(cursor?: string) {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (action.trim()) params.set("action", action.trim());
      if (resource.trim()) params.set("resource", resource.trim());
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      params.set("limit", "60");
      if (cursor) params.set("cursor", cursor);
      const res = await adminFetch(`/api/admin/audit?${params.toString()}`);
      if (res.ok) {
        const body = (await res.json()) as {
          logs: AuditLogRow[];
          nextCursor?: string | null;
        };
        setLogs((prev) => (cursor ? [...prev, ...body.logs] : body.logs));
        setNextCursor(body.nextCursor ?? null);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleFilter(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await fetchLogs();
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleFilter}
        className="grid gap-3 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-4 shadow-2xs sm:grid-cols-2 lg:grid-cols-5"
      >
        <input
          placeholder="Filtrar ação (ex: pages.publish)"
          value={action}
          onChange={(e) => setAction(e.target.value)}
          className="rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-xs text-[var(--theme-on-surface,#241F21)]"
        />
        <input
          placeholder="Recurso (ex: page, product, lead)"
          value={resource}
          onChange={(e) => setResource(e.target.value)}
          className="rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-xs text-[var(--theme-on-surface,#241F21)]"
        />
        <input
          type="date"
          aria-label="Data inicial"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-xs text-[var(--theme-on-surface,#241F21)]"
        />
        <input
          type="date"
          aria-label="Data final"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-xs text-[var(--theme-on-surface,#241F21)]"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-[var(--theme-primary,#241F21)] px-4 py-2 text-xs font-bold uppercase text-white hover:opacity-90 disabled:opacity-60"
        >
          {loading ? "Filtrando..." : "Filtrar eventos"}
        </button>
      </form>

      <div className="overflow-hidden rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white shadow-2xs">
        <div className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-5 py-3">
          <h2 className="font-display text-base font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
            Trilha de Auditoria ({logs.length} eventos)
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[#F9F9FA] uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              <tr>
                <th className="px-4 py-3">Data/Hora</th>
                <th className="px-4 py-3">Ator</th>
                <th className="px-4 py-3">Ação</th>
                <th className="px-4 py-3">Recurso</th>
                <th className="px-4 py-3">Metadados</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--theme-outline,#D4D6D9)]">
              {logs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-[var(--theme-text-secondary,#5C5C5C)]"
                  >
                    Nenhum evento de auditoria encontrado para os filtros selecionados.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F9F9FA]">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-[var(--theme-text-secondary,#5C5C5C)]">
                      {new Date(log.createdAt).toLocaleString("pt-BR")}
                    </td>
                    <td className="px-4 py-3">
                      {log.actorUser ? (
                        <div>
                          <p className="font-semibold text-[var(--theme-on-surface,#241F21)]">
                            {log.actorUser.name}
                          </p>
                          <p className="text-[11px] text-[var(--theme-text-secondary,#5C5C5C)]">
                            {log.actorUser.email}
                          </p>
                        </div>
                      ) : (
                        <span className="text-[var(--theme-text-secondary,#5C5C5C)]">
                          Sistema / Cron
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-[var(--theme-primary,#241F21)] px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[var(--theme-on-surface,#241F21)]">
                      {log.resource}
                      {log.resourceId ? (
                        <span className="block text-[10px] text-[var(--theme-text-secondary,#5C5C5C)]">
                          {log.resourceId}
                        </span>
                      ) : null}
                    </td>
                    <td className="max-w-xs px-4 py-3">
                      {log.metadata ? (
                        <pre className="overflow-x-auto rounded bg-[var(--theme-surface-alt,#F2F3F4)] p-2 font-mono text-[10px] text-[var(--theme-on-surface,#241F21)]">
                          {JSON.stringify(log.metadata, null, 2)}
                        </pre>
                      ) : (
                        <span className="text-[var(--theme-text-secondary,#5C5C5C)]">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {nextCursor ? (
          <div className="border-t border-[var(--theme-outline,#D4D6D9)] bg-[#F9F9FA] px-5 py-3 text-center">
            <button
              type="button"
              disabled={loading}
              onClick={() => void fetchLogs(nextCursor)}
              className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-4 py-1.5 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] hover:border-[var(--theme-action,#F58321)] disabled:opacity-60"
            >
              {loading ? "Carregando..." : "Carregar mais eventos"}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
