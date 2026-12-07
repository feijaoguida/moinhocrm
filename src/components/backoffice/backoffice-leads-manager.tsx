"use client";

import Link from "next/link";
import { useState } from "react";

export interface PlatformLeadRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  segment: string | null;
  desiredPlan: string | null;
  message: string;
  status: string;
  notes: string | null;
  convertedTenantId: string | null;
  convertedTenant: { id: string; name: string; slug: string } | null;
  createdAt: string | Date;
}

const LEAD_STATUS_OPTIONS = [
  { value: "NEW", label: "Novo" },
  { value: "CONTACTED", label: "Contatado" },
  { value: "QUALIFIED", label: "Qualificado" },
  { value: "PROPOSAL_SENT", label: "Proposta enviada" },
  { value: "WON", label: "Convertido" },
  { value: "LOST", label: "Perdido" },
  { value: "ARCHIVED", label: "Arquivado" },
] as const;

const PLAN_LABELS: Record<string, string> = {
  starter: "Starter",
  professional: "Profissional",
  enterprise: "Enterprise",
};

function formatDate(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export function BackofficeLeadsManager({ initialLeads }: { initialLeads: PlatformLeadRow[] }) {
  const [leads, setLeads] = useState<PlatformLeadRow[]>(initialLeads);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [selectedLead, setSelectedLead] = useState<PlatformLeadRow | null>(null);
  const [editStatus, setEditStatus] = useState("NEW");
  const [editNotes, setEditNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function refresh(nextStatus = statusFilter, nextSearch = search) {
    const params = new URLSearchParams();
    if (nextStatus) params.set("status", nextStatus);
    if (nextSearch.trim()) params.set("search", nextSearch.trim());
    const qs = params.toString();
    const res = await fetch(`/api/backoffice/leads${qs ? `?${qs}` : ""}`);
    if (res.ok) {
      const body = (await res.json()) as { leads: PlatformLeadRow[] };
      setLeads(body.leads);
    }
  }

  function openLead(lead: PlatformLeadRow) {
    setSelectedLead(lead);
    setEditStatus(lead.status);
    setEditNotes(lead.notes ?? "");
    setFeedback(null);
  }

  async function handleSaveLead(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedLead) return;
    setIsSaving(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/backoffice/leads/${selectedLead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: editStatus,
          notes: editNotes.trim() || null,
        }),
      });
      if (!res.ok) {
        setFeedback("Não foi possível atualizar o lead.");
        return;
      }

      const body = (await res.json()) as { lead: PlatformLeadRow };
      setLeads((prev) => prev.map((item) => (item.id === body.lead.id ? body.lead : item)));
      setSelectedLead(body.lead);
      setFeedback("Lead atualizado com sucesso.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome, empresa ou e-mail..."
            className="w-64 rounded border border-[var(--platform-outline,#DCE3F1)] px-3 py-1.5 text-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => {
              const val = e.target.value;
              setStatusFilter(val);
              void refresh(val, search);
            }}
            className="rounded border border-[var(--platform-outline,#DCE3F1)] bg-white px-3 py-1.5 text-sm"
          >
            <option value="">Todos os status</option>
            {LEAD_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void refresh()}
            className="rounded bg-[var(--platform-primary,#11182E)] px-4 py-1.5 text-xs font-bold uppercase text-white hover:opacity-90"
          >
            Filtrar
          </button>
        </div>

        <span className="text-xs font-medium text-[var(--platform-text-secondary,#475569)]">
          {leads.length} lead(s) comercial(is)
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white lg:col-span-7">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--platform-outline,#DCE3F1)] bg-[var(--platform-surface-alt,#F5F7FB)] text-xs uppercase text-[var(--platform-text-secondary,#475569)]">
                <tr>
                  <th className="px-4 py-3">Empresa / Contato</th>
                  <th className="px-4 py-3">Plano</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Recebido</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--platform-outline,#DCE3F1)]">
                {leads.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-sm text-[var(--platform-text-secondary,#475569)]"
                    >
                      Nenhum lead comercial recebido pela página do SaaS até o momento.
                    </td>
                  </tr>
                ) : (
                  leads.map((lead) => (
                    <tr
                      key={lead.id}
                      className={
                        selectedLead?.id === lead.id ? "bg-[var(--platform-action,#2563EB)]/10" : ""
                      }
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[var(--platform-on-surface,#11182E)]">
                          {lead.company || lead.name}
                        </p>
                        <p className="text-xs text-[var(--platform-text-secondary,#475569)]">
                          {lead.name} · {lead.email}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--platform-on-surface,#11182E)]">
                        {lead.desiredPlan
                          ? (PLAN_LABELS[lead.desiredPlan] ?? lead.desiredPlan)
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-[var(--platform-surface-alt,#F5F7FB)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--platform-on-surface,#11182E)]">
                          {LEAD_STATUS_OPTIONS.find((s) => s.value === lead.status)?.label ??
                            lead.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--platform-text-secondary,#475569)]">
                        {formatDate(lead.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openLead(lead)}
                          className="rounded border border-[var(--platform-outline,#DCE3F1)] px-3 py-1 text-xs font-semibold text-[var(--platform-on-surface,#11182E)] hover:bg-[var(--platform-surface-alt,#F5F7FB)]"
                        >
                          Abrir
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-5 lg:col-span-5">
          {selectedLead ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-[var(--platform-outline,#DCE3F1)] pb-3">
                <div>
                  <h2 className="font-display text-xl font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
                    {selectedLead.company || selectedLead.name}
                  </h2>
                  <p className="text-xs text-[var(--platform-text-secondary,#475569)]">
                    {selectedLead.name} · {selectedLead.email}
                  </p>
                </div>
                {selectedLead.convertedTenant ? (
                  <Link
                    href={`/backoffice/tenants/${selectedLead.convertedTenant.id}`}
                    className="rounded bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:underline"
                  >
                    Tenant: {selectedLead.convertedTenant.slug}
                  </Link>
                ) : (
                  <Link
                    href={`/backoffice/tenants?fromLead=${selectedLead.id}`}
                    className="rounded bg-[var(--platform-action,#2563EB)] px-3 py-1.5 text-xs font-bold uppercase text-[var(--platform-on-action,#FFFFFF)] hover:opacity-90"
                  >
                    + Provisionar Tenant
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 rounded bg-[var(--platform-surface-alt,#F5F7FB)] p-3 text-xs">
                <div>
                  <span className="font-semibold text-[var(--platform-text-secondary,#475569)]">
                    Telefone:
                  </span>{" "}
                  <span>{selectedLead.phone || "—"}</span>
                </div>
                <div>
                  <span className="font-semibold text-[var(--platform-text-secondary,#475569)]">
                    Segmento:
                  </span>{" "}
                  <span>{selectedLead.segment || "—"}</span>
                </div>
                <div>
                  <span className="font-semibold text-[var(--platform-text-secondary,#475569)]">
                    Plano:
                  </span>{" "}
                  <span>
                    {selectedLead.desiredPlan
                      ? (PLAN_LABELS[selectedLead.desiredPlan] ?? selectedLead.desiredPlan)
                      : "Não informado"}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-[var(--platform-text-secondary,#475569)]">
                    Data:
                  </span>{" "}
                  <span>{formatDate(selectedLead.createdAt)}</span>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
                  Mensagem recebida
                </p>
                <p className="whitespace-pre-line rounded border border-[var(--platform-outline,#DCE3F1)] bg-[var(--platform-surface-alt,#F5F7FB)] p-3 text-sm text-[var(--platform-on-surface,#11182E)]">
                  {selectedLead.message}
                </p>
              </div>

              <form
                onSubmit={handleSaveLead}
                className="space-y-3 border-t border-[var(--platform-outline,#DCE3F1)] pt-4"
              >
                <div>
                  <label htmlFor="backoffice-lead-status" className="block text-xs font-semibold">
                    Status comercial
                  </label>
                  <select
                    id="backoffice-lead-status"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="mt-1 w-full rounded border border-[var(--platform-outline,#DCE3F1)] bg-white px-3 py-2 text-sm"
                  >
                    {LEAD_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="backoffice-lead-notes" className="block text-xs font-semibold">
                    Notas internas
                  </label>
                  <textarea
                    id="backoffice-lead-notes"
                    rows={3}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Registre observações da reunião de demonstração, domínio desejado e proposta."
                    className="mt-1 w-full rounded border border-[var(--platform-outline,#DCE3F1)] bg-white px-3 py-2 text-sm"
                  />
                </div>

                {feedback ? (
                  <p className="text-xs font-semibold text-emerald-700">{feedback}</p>
                ) : null}

                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded bg-[var(--platform-primary,#11182E)] px-4 py-2 text-xs font-bold uppercase text-white hover:opacity-90 disabled:opacity-60"
                >
                  {isSaving ? "Salvando..." : "Salvar Triagem"}
                </button>
              </form>
            </div>
          ) : (
            <p className="py-12 text-center text-sm text-[var(--platform-text-secondary,#475569)]">
              Selecione um lead comercial na tabela para visualizar detalhes, atualizar o status ou
              provisionar o tenant do cliente.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
