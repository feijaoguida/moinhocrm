"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminFetch } from "@/lib/admin/paths";

export interface DnsRecordPayload {
  type: "A" | "CNAME" | "TXT";
  name: string;
  value: string;
  purpose: "routing" | "verification";
}

export interface DomainVerificationPayload {
  provider: "mock" | "vercel";
  verified: boolean;
  misconfigured: boolean;
  dnsRecords: DnsRecordPayload[];
  checkedAt?: string;
  message?: string;
}

export interface DomainRow {
  id: string;
  hostname: string;
  isPrimary: boolean;
  status: string;
  verifiedAt: string | null;
  lastCheckedAt: string | null;
  redirectToHostname: string | null;
  verificationJson: DomainVerificationPayload | null;
  createdAt: string;
}

export interface TenantAccessUrlsView {
  pathUrl: string;
  subdomainUrl: string | null;
  primaryCustomDomainUrl: string | null;
}

function getFallbackDnsRecords(hostname: string): DnsRecordPayload[] {
  const labels = hostname.trim().toLowerCase().split(".").filter(Boolean);
  const isBrApex = labels.length === 3 && labels[2] === "br";
  const isApex = labels.length <= 2 || isBrApex;
  if (isApex) {
    return [{ type: "A", name: "@", value: "76.76.21.21", purpose: "routing" }];
  }
  return [
    {
      type: "CNAME",
      name: labels[0] || "www",
      value: "cname.vercel-dns.com",
      purpose: "routing",
    },
  ];
}

export function DomainsManager({
  initialDomains,
  tenantSlug,
  accessUrls,
  vercelMode,
  allowCustomDomains,
}: {
  initialDomains: DomainRow[];
  tenantSlug: string;
  accessUrls: TenantAccessUrlsView;
  vercelMode: "mock" | "live";
  allowCustomDomains: boolean;
}) {
  const router = useRouter();
  const [domains, setDomains] = useState<DomainRow[]>(initialDomains);
  const [hostname, setHostname] = useState("");
  const [redirectToHostname, setRedirectToHostname] = useState("");
  const [isPrimary, setIsPrimary] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function refresh() {
    const res = await adminFetch("/api/admin/domains");
    if (res.ok) {
      const body = (await res.json()) as { domains: DomainRow[] };
      setDomains(body.domains);
    }
    router.refresh();
  }

  async function handleCopy(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard API unavailable
    }
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const res = await adminFetch("/api/admin/domains", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hostname,
          isPrimary,
          redirectToHostname: redirectToHostname.trim() || null,
        }),
      });
      const body = (await res.json().catch(() => null)) as {
        domain?: DomainRow;
        error?: { message?: string };
      } | null;
      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Erro ao adicionar domínio.");
        return;
      }
      setHostname("");
      setRedirectToHostname("");
      setIsPrimary(false);
      setMessage(
        body?.domain?.status === "ACTIVE"
          ? "Domínio adicionado e verificado com sucesso!"
          : "Domínio cadastrado! Configure os registros DNS abaixo no Registro.br e clique em Verificar DNS.",
      );
      await refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleVerify(domain: DomainRow) {
    setMessage(null);
    setErrorMessage(null);
    setVerifyingId(domain.id);
    try {
      const res = await adminFetch(`/api/admin/domains/${domain.id}/verify`, {
        method: "POST",
      });
      const body = (await res.json().catch(() => null)) as {
        domain?: DomainRow;
        verification?: DomainVerificationPayload;
        error?: { message?: string };
      } | null;
      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Não foi possível verificar o DNS.");
        return;
      }
      setMessage(
        body?.verification?.message ??
          (body?.domain?.status === "ACTIVE"
            ? "DNS verificado e domínio ativado!"
            : "Ainda aguardando propagação do DNS."),
      );
      await refresh();
    } finally {
      setVerifyingId(null);
    }
  }

  async function handleUpdate(id: string, patch: { isPrimary?: boolean; status?: string }) {
    setMessage(null);
    setErrorMessage(null);
    const res = await adminFetch(`/api/admin/domains/${id}`, {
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
    const res = await adminFetch(`/api/admin/domains/${domain.id}`, { method: "DELETE" });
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
      <section className="rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--theme-outline,#D4D6D9)] pb-3">
          <div>
            <h2 className="font-display text-base font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
              Endereços de acesso do site ({tenantSlug})
            </h2>
            <p className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
              Seu site já funciona imediatamente pela URL padrão abaixo, mesmo antes de apontar um
              domínio próprio.
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${
              vercelMode === "live"
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            Vercel DNS: {vercelMode === "live" ? "Produção (Live)" : "Simulado (Local/Homolog)"}
          </span>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[#F9F9FA] p-3">
            <p className="text-[11px] font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              URL por Path
            </p>
            <p className="mt-1 break-all font-mono text-xs font-semibold text-[var(--theme-on-surface,#241F21)]">
              {accessUrls.pathUrl}
            </p>
          </div>
          <div className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[#F9F9FA] p-3">
            <p className="text-[11px] font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              Subdomínio SaaS
            </p>
            <p className="mt-1 break-all font-mono text-xs font-semibold text-[var(--theme-on-surface,#241F21)]">
              {accessUrls.subdomainUrl ?? "Disponível após configurar domínio raiz próprio"}
            </p>
          </div>
          <div className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[#F9F9FA] p-3">
            <p className="text-[11px] font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              Domínio Próprio
            </p>
            <p className="mt-1 break-all font-mono text-xs font-semibold text-[var(--theme-on-surface,#241F21)]">
              {accessUrls.primaryCustomDomainUrl ?? "Nenhum domínio próprio ativo"}
            </p>
          </div>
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

      {!allowCustomDomains ? (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Domínios customizados estão desabilitados para este tenant no momento. Contate o
          administrador da plataforma no Backoffice para habilitar.
        </div>
      ) : (
        <form
          onSubmit={handleCreate}
          className="grid gap-3 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-5 md:grid-cols-12 md:items-end"
        >
          <div className="md:col-span-5">
            <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              Domínio Próprio (Registro.br / DNS externo) *
            </label>
            <input
              required
              value={hostname}
              onChange={(e) => setHostname(e.target.value)}
              placeholder="ex: empresa1.com.br ou www.empresa1.com.br"
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 font-mono text-sm text-[var(--theme-on-surface,#241F21)]"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              Redirecionar para (opcional)
            </label>
            <input
              value={redirectToHostname}
              onChange={(e) => setRedirectToHostname(e.target.value)}
              placeholder="ex: www.empresa1.com.br"
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 font-mono text-sm text-[var(--theme-on-surface,#241F21)]"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 pb-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] md:col-span-2">
            <input
              type="checkbox"
              checked={isPrimary}
              onChange={(e) => setIsPrimary(e.target.checked)}
            />
            <span>Principal</span>
          </label>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-md bg-[var(--theme-action,#F58321)] px-4 py-2 text-xs font-bold uppercase text-[var(--theme-on-action,#241F21)] hover:opacity-90 disabled:opacity-60"
            >
              {isSubmitting ? "Registrando..." : "+ Conectar"}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {domains.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--theme-outline,#D4D6D9)] bg-white p-8 text-center text-sm text-[var(--theme-text-secondary,#5C5C5C)]">
            Nenhum domínio próprio cadastrado ainda. Use o formulário acima após comprar seu domínio
            (ex.: no Registro.br).
          </div>
        ) : (
          domains.map((d) => {
            const dnsRecords =
              d.verificationJson?.dnsRecords && d.verificationJson.dnsRecords.length > 0
                ? d.verificationJson.dnsRecords
                : getFallbackDnsRecords(d.hostname);
            return (
              <div
                key={d.id}
                className="overflow-hidden rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--theme-outline,#D4D6D9)] bg-[#F9F9FA] px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[var(--theme-on-surface,#241F21)]">
                      {d.hostname}
                    </span>
                    {d.isPrimary ? (
                      <span className="rounded-full bg-[var(--theme-action,#F58321)]/20 px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--theme-action,#A34C00)]">
                        Principal
                      </span>
                    ) : null}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        d.status === "ACTIVE"
                          ? "bg-emerald-100 text-emerald-800"
                          : d.status === "PENDING"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-zinc-200 text-zinc-700"
                      }`}
                    >
                      {d.status === "PENDING" ? "AGUARDANDO DNS" : d.status}
                    </span>
                    {d.redirectToHostname ? (
                      <span className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                        → redireciona para <code className="font-mono">{d.redirectToHostname}</code>
                      </span>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={verifyingId === d.id}
                      onClick={() => void handleVerify(d)}
                      className="rounded border border-[var(--theme-action,#F58321)] bg-[var(--theme-action,#F58321)]/15 px-3 py-1 text-xs font-bold text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-action,#F58321)]/30 disabled:opacity-60"
                    >
                      {verifyingId === d.id ? "Verificando..." : "Verificar DNS"}
                    </button>
                    {!d.isPrimary ? (
                      <button
                        type="button"
                        onClick={() => void handleUpdate(d.id, { isPrimary: true })}
                        className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2.5 py-1 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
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
                      className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2.5 py-1 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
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
                </div>

                {d.status !== "ACTIVE" ? (
                  <div className="space-y-3 p-5">
                    <p className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                      <strong>Passo a passo no Registro.br:</strong> Acesse o painel do domínio →
                      <em> Editar Zona DNS</em> → adicione os registros abaixo e aguarde a
                      propagação (geralmente alguns minutos). Depois clique em{" "}
                      <strong>Verificar DNS</strong>.
                    </p>
                    <div className="overflow-x-auto rounded border border-[var(--theme-outline,#D4D6D9)]">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
                          <tr>
                            <th className="px-3 py-2">Tipo</th>
                            <th className="px-3 py-2">Nome / Host</th>
                            <th className="px-3 py-2">Valor / Destino</th>
                            <th className="px-3 py-2 text-right">Copiar</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--theme-outline,#D4D6D9)]">
                          {dnsRecords.map((rec, idx) => {
                            const copyId = `${d.id}-${idx}`;
                            return (
                              <tr key={copyId}>
                                <td className="px-3 py-2 font-mono font-bold text-[var(--theme-on-surface,#241F21)]">
                                  {rec.type}
                                </td>
                                <td className="px-3 py-2 font-mono text-[var(--theme-on-surface,#241F21)]">
                                  {rec.name}
                                </td>
                                <td className="px-3 py-2 font-mono text-[var(--theme-on-surface,#241F21)]">
                                  {rec.value}
                                </td>
                                <td className="px-3 py-2 text-right">
                                  <button
                                    type="button"
                                    onClick={() => void handleCopy(copyId, rec.value)}
                                    className="rounded border border-[var(--theme-outline,#D4D6D9)] px-2 py-0.5 text-[11px] font-semibold hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
                                  >
                                    {copiedKey === copyId ? "Copiado!" : "Copiar"}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                    <span>
                      SSL/HTTPS ativo e roteamento multi-tenant pronto para{" "}
                      <strong className="font-mono text-[var(--theme-on-surface,#241F21)]">
                        {d.hostname}
                      </strong>
                      .
                    </span>
                    {d.lastCheckedAt ? (
                      <span>
                        Última checagem: {new Date(d.lastCheckedAt).toLocaleString("pt-BR")}
                      </span>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
