"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { adminFetch, extractAdminBasePathFromPathname, withTenantApiPath } from "@/lib/admin/paths";

export interface LeadRow {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  company: string | null;
  source: string;
  originPath?: string | null;
  status: string;
  message: string;
  notes?: string | null;
  consentAccepted?: boolean;
  createdAt?: string;
  product: { name: string } | null;
}

const LEAD_STATUS_OPTIONS = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "PROPOSAL_SENT",
  "WON",
  "LOST",
  "ARCHIVED",
] as const;

const LEAD_STATUS_META: Record<string, { label: string; cls: string }> = {
  NEW: { label: "Novo", cls: "border-amber-300 bg-amber-50 text-amber-800" },
  CONTACTED: { label: "Contatado", cls: "border-sky-300 bg-sky-50 text-sky-800" },
  QUALIFIED: { label: "Qualificado", cls: "border-indigo-300 bg-indigo-50 text-indigo-800" },
  PROPOSAL_SENT: {
    label: "Proposta Enviada",
    cls: "border-purple-300 bg-purple-50 text-purple-800",
  },
  WON: { label: "Ganho", cls: "border-emerald-300 bg-emerald-50 text-emerald-800" },
  LOST: { label: "Perdido", cls: "border-red-300 bg-red-50 text-red-800" },
  ARCHIVED: { label: "Arquivado", cls: "border-zinc-300 bg-zinc-100 text-zinc-700" },
};

function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "short",
  });
}

function buildLeadWhatsappUrl(phone?: string | null): string | null {
  const digits = (phone ?? "").replace(/\D+/g, "");
  if (digits.length < 10) return null;
  return `https://wa.me/${digits.length <= 11 ? `55${digits}` : digits}`;
}

export function LeadsManager({ initialLeads }: { initialLeads: LeadRow[] }) {
  const router = useRouter();
  const basePath = extractAdminBasePathFromPathname(usePathname());
  const [leads, setLeads] = useState<LeadRow[]>(initialLeads);
  const [nextCursor, setNextCursor] = useState<string | null>(
    initialLeads.length >= 50 ? (initialLeads[initialLeads.length - 1]?.id ?? null) : null,
  );
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const [selectedLead, setSelectedLead] = useState<LeadRow | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [statusDraft, setStatusDraft] = useState("NEW");
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function reloadLeads() {
    const listRes = await adminFetch("/api/admin/leads?limit=50");
    if (listRes.ok) {
      const body = (await listRes.json()) as { leads: LeadRow[]; nextCursor?: string | null };
      setLeads(body.leads);
      setNextCursor(body.nextCursor ?? null);
    }
    router.refresh();
  }

  async function handleLoadMore() {
    if (!nextCursor) return;
    setIsLoadingMore(true);
    try {
      const res = await adminFetch(
        `/api/admin/leads?limit=50&cursor=${encodeURIComponent(nextCursor)}`,
      );
      if (res.ok) {
        const body = (await res.json()) as { leads: LeadRow[]; nextCursor?: string | null };
        setLeads((prev) => [...prev, ...body.leads]);
        setNextCursor(body.nextCursor ?? null);
      }
    } finally {
      setIsLoadingMore(false);
    }
  }

  async function handleStatusChange(id: string, status: string) {
    const res = await adminFetch(`/api/admin/leads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await reloadLeads();
    }
  }

  function openLeadDrawer(lead: LeadRow) {
    setSelectedLead(lead);
    setNotesDraft(lead.notes ?? "");
    setStatusDraft(lead.status);
    setFeedback(null);
  }

  async function handleSaveDetails(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedLead) return;
    setIsSaving(true);
    setFeedback(null);
    try {
      const res = await adminFetch(`/api/admin/leads/${selectedLead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: statusDraft,
          notes: notesDraft.trim() || null,
        }),
      });
      if (res.ok) {
        setFeedback("Atendimento e anotações salvos com sucesso!");
        setSelectedLead(null);
        await reloadLeads();
      }
    } finally {
      setIsSaving(false);
    }
  }

  const exportParams = new URLSearchParams();
  if (statusFilter !== "ALL") exportParams.set("status", statusFilter);
  if (search.trim()) exportParams.set("search", search.trim());
  const exportHref = withTenantApiPath(
    basePath,
    `/api/admin/leads/export${exportParams.toString() ? `?${exportParams.toString()}` : ""}`,
  );

  const filteredLeads = leads.filter((lead) => {
    if (statusFilter !== "ALL" && lead.status !== statusFilter) return false;
    if (search.trim()) {
      const term = search.toLowerCase();
      return (
        lead.name.toLowerCase().includes(term) ||
        lead.email.toLowerCase().includes(term) ||
        (lead.company ?? "").toLowerCase().includes(term) ||
        (lead.product?.name ?? "").toLowerCase().includes(term)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {feedback ? (
        <p
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800"
        >
          {feedback}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter("ALL")}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              statusFilter === "ALL"
                ? "bg-[var(--theme-primary,#241F21)] text-white"
                : "bg-[var(--theme-surface-alt,#F2F3F4)] text-[var(--theme-text-secondary,#5C5C5C)] hover:text-[var(--theme-on-surface,#241F21)]"
            }`}
          >
            Todos ({leads.length})
          </button>
          {LEAD_STATUS_OPTIONS.map((st) => {
            const count = leads.filter((l) => l.status === st).length;
            if (count === 0 && statusFilter !== st) return null;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                  statusFilter === st
                    ? "bg-[var(--theme-primary,#241F21)] text-white"
                    : "bg-[var(--theme-surface-alt,#F2F3F4)] text-[var(--theme-text-secondary,#5C5C5C)] hover:text-[var(--theme-on-surface,#241F21)]"
                }`}
              >
                {LEAD_STATUS_META[st]?.label ?? st} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente, empresa ou máquina..."
            className="w-56 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-3 py-1.5 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:bg-white focus:outline-none"
          />
          <a
            href={exportHref}
            className="rounded-md border border-[var(--theme-primary,#241F21)] bg-[var(--theme-primary,#241F21)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2E282A]"
          >
            Exportar CSV ↓
          </a>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white">
        {filteredLeads.length === 0 ? (
          <p className="p-8 text-center text-sm text-[var(--theme-text-secondary,#5C5C5C)]">
            Nenhum lead encontrado para este filtro.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)]">
              <tr>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                  Data / Contato
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                  Empresa / Interesse
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                  Mensagem & Notas
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                  Status / Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--theme-outline,#D4D6D9)]">
              {filteredLeads.map((lead) => {
                const statusStyle =
                  LEAD_STATUS_META[lead.status]?.cls ??
                  "border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] text-[var(--theme-on-surface,#241F21)]";
                const waUrl = buildLeadWhatsappUrl(lead.phone);
                return (
                  <tr key={lead.id} className="hover:bg-[var(--theme-surface-alt,#F2F3F4)]/60">
                    <td className="px-4 py-3">
                      <p className="text-[11px] font-medium text-[#8C8789] tabular-nums">
                        {formatDateTime(lead.createdAt)}
                      </p>
                      <p className="font-semibold text-[var(--theme-on-surface,#241F21)]">
                        {lead.name}
                      </p>
                      <p className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                        {lead.email}
                      </p>
                      {lead.phone ? (
                        <p className="text-xs font-medium text-[var(--theme-action,#A34C00)] tabular-nums">
                          {lead.phone}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium text-[var(--theme-on-surface,#241F21)]">
                        {lead.company || "—"}
                      </p>
                      {lead.product?.name ? (
                        <span className="mt-1 inline-block rounded bg-[var(--theme-action,#F58321)]/15 px-2 py-0.5 font-semibold text-[var(--theme-action,#A34C00)]">
                          {lead.product.name}
                        </span>
                      ) : (
                        <span className="text-[var(--theme-text-secondary,#5C5C5C)]">
                          {lead.originPath || lead.source}
                        </span>
                      )}
                    </td>
                    <td className="max-w-md px-4 py-3 text-xs leading-relaxed text-[var(--theme-text-secondary,#5C5C5C)]">
                      <p className="line-clamp-2">{lead.message}</p>
                      {lead.notes ? (
                        <p className="mt-1 rounded bg-amber-50 px-2 py-1 text-[11px] text-amber-900">
                          <strong>Nota:</strong> {lead.notes}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1.5">
                        <select
                          aria-label={`Status do lead ${lead.name}`}
                          value={lead.status}
                          onChange={(e) => handleStatusChange(lead.id, e.target.value)}
                          className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold ${statusStyle}`}
                        >
                          {LEAD_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {LEAD_STATUS_META[st]?.label ?? st}
                            </option>
                          ))}
                        </select>
                        <div className="flex flex-wrap gap-1">
                          <button
                            type="button"
                            onClick={() => openLeadDrawer(lead)}
                            className="rounded bg-[var(--theme-primary,#241F21)] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#2E282A]"
                          >
                            Detalhes & Notas
                          </button>
                          <a
                            href={`mailto:${lead.email}`}
                            className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2 py-1 text-[11px] font-medium text-[var(--theme-on-surface,#241F21)] hover:border-[var(--theme-action,#F58321)]"
                          >
                            E-mail
                          </a>
                          {waUrl ? (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-800"
                            >
                              WhatsApp ↗
                            </a>
                          ) : null}
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {nextCursor ? (
          <div className="border-t border-[var(--theme-outline,#D4D6D9)] bg-[#F9F9FA] px-5 py-3 text-center">
            <button
              type="button"
              disabled={isLoadingMore}
              onClick={() => void handleLoadMore()}
              className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-4 py-1.5 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] hover:border-[var(--theme-action,#F58321)] disabled:opacity-60"
            >
              {isLoadingMore ? "Carregando..." : "Carregar mais leads"}
            </button>
          </div>
        ) : null}
      </div>

      {/* Lead Details & Notes Drawer */}
      {selectedLead ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-label={`Detalhes do lead ${selectedLead.name}`}
        >
          <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-primary,#241F21)] px-6 py-4 text-white">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-action,#F58321)]">
                  Atendimento Comercial
                </p>
                <h2 className="font-display text-xl font-bold uppercase">{selectedLead.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="rounded border border-[#3E3739] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Fechar ✕
              </button>
            </div>

            <form onSubmit={handleSaveDetails} className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-4 overflow-y-auto p-6 text-sm">
                <div className="space-y-1 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-4 text-xs">
                  <p>
                    <strong>Recebido em:</strong> {formatDateTime(selectedLead.createdAt)}
                  </p>
                  <p>
                    <strong>E-mail:</strong> {selectedLead.email}
                  </p>
                  <p>
                    <strong>Telefone:</strong> {selectedLead.phone || "—"}
                  </p>
                  <p>
                    <strong>Empresa:</strong> {selectedLead.company || "—"}
                  </p>
                  <p>
                    <strong>Equipamento:</strong> {selectedLead.product?.name || "Contato geral"}
                  </p>
                  <p>
                    <strong>Origem:</strong> {selectedLead.originPath || selectedLead.source}
                  </p>
                  <p>
                    <strong>Consentimento LGPD:</strong>{" "}
                    {selectedLead.consentAccepted ? "Confirmado" : "Legado / Não informado"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                    Mensagem do cliente
                  </p>
                  <p className="mt-1 whitespace-pre-line rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white p-3 text-sm text-[var(--theme-on-surface,#241F21)]">
                    {selectedLead.message}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                    Status do Funil
                  </label>
                  <select
                    value={statusDraft}
                    onChange={(e) => setStatusDraft(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
                  >
                    {LEAD_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {LEAD_STATUS_META[st]?.label ?? st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                    Anotações Internas do Atendimento
                  </label>
                  <textarea
                    rows={5}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    placeholder="Registre retornos, proposta enviada, prazo ou observações técnicas..."
                    className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-6 py-4">
                <button
                  type="button"
                  onClick={() => setSelectedLead(null)}
                  className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-4 py-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-md bg-[var(--theme-action,#F58321)] px-5 py-2 text-xs font-bold uppercase text-[var(--theme-on-action,#241F21)] disabled:opacity-60"
                >
                  {isSaving ? "Salvando..." : "Salvar Atendimento"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
