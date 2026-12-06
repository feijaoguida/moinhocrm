"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export interface DomainRow {
  id: string;
  hostname: string;
  isPrimary: boolean;
  status: string;
  verifiedAt: string | null;
  createdAt: string;
}

export function DomainsManager({ initialDomains }: { initialDomains: DomainRow[] }) {
  const router = useRouter();
  const [domains, setDomains] = useState<DomainRow[]>(initialDomains);
  const [hostname, setHostname] = useState("");
  const [isPrimary, setIsPrimary] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function refresh() {
    const res = await fetch("/api/admin/domains");
    if (res.ok) {
      const body = (await res.json()) as { domains: DomainRow[] };
      setDomains(body.domains);
    }
    router.refresh();
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/domains", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hostname, isPrimary, status: "ACTIVE" }),
      });
      const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Erro ao adicionar domínio.");
        return;
      }
      setHostname("");
      setIsPrimary(false);
      setMessage("Domínio adicionado ao tenant.");
      await refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleUpdate(id: string, patch: { isPrimary?: boolean; status?: string }) {
    setMessage(null);
    setErrorMessage(null);
    const res = await fetch(`/api/admin/domains/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    if (!res.ok) {
      setErrorMessage(body?.error?.message ?? "Não foi possível atualizar o domínio.");
      return;
    }
    setMessage("Domínio atualizado.");
    await refresh();
  }

  async function handleDelete(domain: DomainRow) {
    if (!window.confirm(`Remover o domínio "${domain.hostname}"?`)) return;
    setMessage(null);
    setErrorMessage(null);
    const res = await fetch(`/api/admin/domains/${domain.id}`, { method: "DELETE" });
    const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    if (!res.ok) {
      setErrorMessage(body?.error?.message ?? "Não foi possível remover o domínio.");
      return;
    }
    setMessage("Domínio removido.");
    await refresh();
  }

  return (
    <div className="space-y-6">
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

      <form
        onSubmit={handleCreate}
        className="flex flex-wrap items-end gap-3 rounded-lg border border-[#D4D6D9] bg-white p-5"
      >
        <div className="min-w-[260px] flex-1">
          <label className="block text-xs font-semibold uppercase text-[#5C5C5C]">
            Novo Hostname *
          </label>
          <input
            required
            value={hostname}
            onChange={(e) => setHostname(e.target.value)}
            placeholder="ex: www.moinhomaquinas.com.br"
            className="mt-1 w-full rounded-md border border-[#D4D6D9] px-3 py-2 font-mono text-sm text-[#241F21]"
          />
        </div>
        <label className="flex cursor-pointer items-center gap-2 pb-2 text-xs font-semibold text-[#241F21]">
          <input
            type="checkbox"
            checked={isPrimary}
            onChange={(e) => setIsPrimary(e.target.checked)}
          />
          <span>Definir como principal</span>
        </label>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-md bg-[#F58321] px-4 py-2 text-xs font-bold uppercase text-[#241F21] hover:opacity-90 disabled:opacity-60"
        >
          {isSubmitting ? "Adicionando..." : "+ Adicionar domínio"}
        </button>
      </form>

      <div className="overflow-hidden rounded-lg border border-[#D4D6D9] bg-white">
        <div className="border-b border-[#D4D6D9] bg-[#F2F3F4] px-5 py-3">
          <h2 className="font-display text-base font-bold uppercase text-[#241F21]">
            Domínios Vinculados ({domains.length})
          </h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#D4D6D9] bg-[#F9F9FA] text-xs uppercase text-[#5C5C5C]">
            <tr>
              <th className="px-4 py-3">Hostname</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D4D6D9]">
            {domains.map((d) => (
              <tr key={d.id}>
                <td className="px-4 py-3 font-mono text-xs font-semibold text-[#241F21]">
                  {d.hostname}{" "}
                  {d.isPrimary ? (
                    <span className="ml-2 rounded-full bg-[#F58321]/20 px-2 py-0.5 text-[10px] font-bold uppercase text-[#A34C00]">
                      Principal
                    </span>
                  ) : null}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      d.status === "ACTIVE"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-zinc-200 text-zinc-700"
                    }`}
                  >
                    {d.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-1.5">
                    {!d.isPrimary ? (
                      <button
                        type="button"
                        onClick={() => void handleUpdate(d.id, { isPrimary: true })}
                        className="rounded border border-[#D4D6D9] px-2.5 py-1 text-xs font-semibold text-[#241F21] hover:bg-[#F2F3F4]"
                      >
                        Tornar principal
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() =>
                        void handleUpdate(d.id, {
                          status: d.status === "ACTIVE" ? "DISABLED" : "ACTIVE",
                        })
                      }
                      className="rounded border border-[#D4D6D9] px-2.5 py-1 text-xs font-semibold text-[#241F21] hover:bg-[#F2F3F4]"
                    >
                      {d.status === "ACTIVE" ? "Desativar" : "Ativar"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(d)}
                      className="rounded border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      Remover
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
