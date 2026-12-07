"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type {
  DomainRow,
  DomainVerificationPayload,
  TenantAccessUrlsView,
} from "@/components/admin/domains-manager";

export interface BackofficeTenantDetailData {
  id: string;
  name: string;
  slug: string;
  status: string;
  planKey: string;
  allowCustomDomains: boolean;
  locale: string;
  timezone: string;
  vercelMode: "mock" | "live";
  accessUrls: TenantAccessUrlsView;
  domains: DomainRow[];
  memberships: Array<{
    id: string;
    status: string;
    role: { key: string; name: string };
    user: { id: string; name: string; email: string; isActive: boolean; isPlatformAdmin: boolean };
  }>;
  _count: {
    pages: number;
    products: number;
    articles: number;
    leads: number;
    mediaAssets: number;
  };
}

export function BackofficeTenantDetail({
  initialTenant,
  activeTenantId,
}: {
  initialTenant: BackofficeTenantDetailData;
  activeTenantId: string;
}) {
  const router = useRouter();
  const [tenant, setTenant] = useState<BackofficeTenantDetailData>(initialTenant);
  const [name, setName] = useState(initialTenant.name);
  const [status, setStatus] = useState(initialTenant.status);
  const [planKey, setPlanKey] = useState(initialTenant.planKey);
  const [allowCustomDomains, setAllowCustomDomains] = useState(initialTenant.allowCustomDomains);

  const [newHostname, setNewHostname] = useState("");
  const [isPrimaryDomain, setIsPrimaryDomain] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [addingDomain, setAddingDomain] = useState(false);
  const [verifyingDomainId, setVerifyingDomainId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function refresh() {
    const res = await fetch(`/api/backoffice/tenants/${tenant.id}`);
    if (res.ok) {
      const body = (await res.json()) as { tenant: BackofficeTenantDetailData };
      setTenant(body.tenant);
      setName(body.tenant.name);
      setStatus(body.tenant.status);
      setPlanKey(body.tenant.planKey);
      setAllowCustomDomains(body.tenant.allowCustomDomains);
    }
    router.refresh();
  }

  async function handleSaveSettings(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setErrorMessage(null);
    setSavingSettings(true);
    try {
      const res = await fetch(`/api/backoffice/tenants/${tenant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, status, planKey, allowCustomDomains }),
      });
      const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Não foi possível salvar configurações.");
        return;
      }
      setMessage("Configurações do tenant atualizadas.");
      await refresh();
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleAddDomain(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setErrorMessage(null);
    setAddingDomain(true);
    try {
      const res = await fetch(`/api/backoffice/tenants/${tenant.id}/domains`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hostname: newHostname, isPrimary: isPrimaryDomain }),
      });
      const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Erro ao cadastrar domínio.");
        return;
      }
      setNewHostname("");
      setMessage(
        "Domínio cadastrado na Vercel. Configure o DNS no Registro.br e clique em Verificar DNS.",
      );
      await refresh();
    } finally {
      setAddingDomain(false);
    }
  }

  async function handleVerifyDomain(domainId: string) {
    setMessage(null);
    setErrorMessage(null);
    setVerifyingDomainId(domainId);
    try {
      const res = await fetch(`/api/backoffice/tenants/${tenant.id}/domains/${domainId}/verify`, {
        method: "POST",
      });
      const body = (await res.json().catch(() => null)) as {
        verification?: DomainVerificationPayload;
        error?: { message?: string };
      } | null;
      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Erro ao verificar DNS.");
        return;
      }
      setMessage(body?.verification?.message ?? "Verificação de DNS concluída.");
      await refresh();
    } finally {
      setVerifyingDomainId(null);
    }
  }

  async function handleDeleteDomain(domainId: string, hostname: string) {
    if (!window.confirm(`Remover o domínio "${hostname}"?`)) return;
    setMessage(null);
    setErrorMessage(null);
    const res = await fetch(`/api/backoffice/tenants/${tenant.id}/domains/${domainId}`, {
      method: "DELETE",
    });
    const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    if (!res.ok) {
      setErrorMessage(body?.error?.message ?? "Erro ao remover domínio.");
      return;
    }
    setMessage("Domínio removido.");
    await refresh();
  }

  async function handleEnterAdmin() {
    setErrorMessage(null);
    const res = await fetch(`/api/backoffice/tenants/${tenant.id}/enter`, { method: "POST" });
    const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    if (!res.ok) {
      setErrorMessage(body?.error?.message ?? "Erro ao acessar admin do tenant.");
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/backoffice/tenants"
          className="text-xs font-semibold uppercase tracking-wide text-[#5C5C5C] hover:text-[#241F21]"
        >
          ← Voltar para Tenants
        </Link>
        {tenant.status === "ACTIVE" ? (
          <button
            type="button"
            onClick={() => void handleEnterAdmin()}
            className="rounded-md bg-[#241F21] px-4 py-2 text-xs font-bold uppercase text-white hover:bg-[#3E3739]"
          >
            Entrar no Admin (/admin) →
          </button>
        ) : null}
      </div>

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

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-[#D4D6D9] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase text-[#5C5C5C]">URL Path</p>
          <a
            href={tenant.accessUrls.pathUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 block break-all font-mono text-xs font-bold text-[#A34C00] underline"
          >
            {tenant.accessUrls.pathUrl}
          </a>
        </div>
        <div className="rounded-lg border border-[#D4D6D9] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase text-[#5C5C5C]">Subdomínio SaaS</p>
          <p className="mt-1 break-all font-mono text-xs font-semibold text-[#241F21]">
            {tenant.accessUrls.subdomainUrl ?? "Indisponível em *.vercel.app"}
          </p>
        </div>
        <div className="rounded-lg border border-[#D4D6D9] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase text-[#5C5C5C]">Uso de Conteúdo</p>
          <p className="mt-1 text-xs font-semibold text-[#241F21]">
            {tenant._count.pages} páginas · {tenant._count.products} produtos ·{" "}
            {tenant._count.articles} artigos · {tenant._count.leads} leads
          </p>
        </div>
      </section>

      <form
        onSubmit={handleSaveSettings}
        className="space-y-4 rounded-lg border border-[#D4D6D9] bg-white p-6"
      >
        <h2 className="font-display text-base font-bold uppercase text-[#241F21]">
          Configurações SaaS & Capacidades
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold uppercase text-[#5C5C5C]">Nome</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#D4D6D9] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[#5C5C5C]">Status</label>
            <select
              value={status}
              disabled={tenant.id === activeTenantId}
              onChange={(e) => setStatus(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#D4D6D9] bg-white px-3 py-2 text-sm disabled:opacity-60"
            >
              <option value="ACTIVE">ACTIVE (Ativo)</option>
              <option value="SUSPENDED">SUSPENDED (Suspenso)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[#5C5C5C]">
              Plano (preparatório)
            </label>
            <input
              value={planKey}
              onChange={(e) => setPlanKey(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#D4D6D9] px-3 py-2 font-mono text-sm"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#241F21]">
            <input
              type="checkbox"
              checked={allowCustomDomains}
              onChange={(e) => setAllowCustomDomains(e.target.checked)}
            />
            <span>Permitir que este tenant conecte domínios próprios</span>
          </label>
          <button
            type="submit"
            disabled={savingSettings}
            className="rounded-md bg-[#F58321] px-4 py-2 text-xs font-bold uppercase text-[#241F21] hover:opacity-90 disabled:opacity-60"
          >
            {savingSettings ? "Salvando..." : "Salvar Alterações"}
          </button>
        </div>
      </form>

      <section className="space-y-4 rounded-lg border border-[#D4D6D9] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold uppercase text-[#241F21]">
            Domínios do Tenant ({tenant.domains.length})
          </h2>
          <span className="rounded-full bg-[#F2F3F4] px-2.5 py-0.5 text-[11px] font-semibold text-[#5C5C5C]">
            Vercel DNS: {tenant.vercelMode === "live" ? "Live" : "Simulado"}
          </span>
        </div>

        <form onSubmit={handleAddDomain} className="flex flex-wrap items-end gap-3">
          <div className="min-w-[240px] flex-1">
            <label className="block text-xs font-semibold uppercase text-[#5C5C5C]">
              Adicionar Domínio
            </label>
            <input
              required
              value={newHostname}
              onChange={(e) => setNewHostname(e.target.value)}
              placeholder="ex: empresa1.com.br"
              className="mt-1 w-full rounded-md border border-[#D4D6D9] px-3 py-2 font-mono text-sm"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 pb-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={isPrimaryDomain}
              onChange={(e) => setIsPrimaryDomain(e.target.checked)}
            />
            <span>Principal</span>
          </label>
          <button
            type="submit"
            disabled={addingDomain}
            className="rounded-md bg-[#241F21] px-4 py-2 text-xs font-bold uppercase text-white hover:bg-[#3E3739] disabled:opacity-60"
          >
            {addingDomain ? "Registrando..." : "+ Adicionar"}
          </button>
        </form>

        <div className="space-y-2">
          {tenant.domains.map((d) => (
            <div
              key={d.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#D4D6D9] bg-[#F9F9FA] px-4 py-3"
            >
              <div>
                <p className="font-mono text-sm font-bold text-[#241F21]">
                  {d.hostname}{" "}
                  <span className="ml-1 rounded bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-[#5C5C5C]">
                    {d.status}
                  </span>
                </p>
                {d.verificationJson?.dnsRecords?.length ? (
                  <p className="mt-1 font-mono text-[11px] text-[#5C5C5C]">
                    DNS:{" "}
                    {d.verificationJson.dnsRecords
                      .map((r) => `${r.type} ${r.name} → ${r.value}`)
                      .join(" | ")}
                  </p>
                ) : null}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={verifyingDomainId === d.id}
                  onClick={() => void handleVerifyDomain(d.id)}
                  className="rounded border border-[#F58321] bg-[#F58321]/15 px-3 py-1 text-xs font-bold text-[#241F21]"
                >
                  {verifyingDomainId === d.id ? "Verificando..." : "Verificar DNS"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteDomain(d.id, d.hostname)}
                  className="rounded border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  Remover
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-[#D4D6D9] bg-white">
        <div className="border-b border-[#D4D6D9] bg-[#F9F9FA] px-5 py-3">
          <h2 className="font-display text-base font-bold uppercase text-[#241F21]">
            Usuários Vinculados ({tenant.memberships.length})
          </h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#D4D6D9] bg-[#F2F3F4] text-xs uppercase text-[#5C5C5C]">
            <tr>
              <th className="px-4 py-2.5">Nome</th>
              <th className="px-4 py-2.5">E-mail</th>
              <th className="px-4 py-2.5">Papel</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D4D6D9]">
            {tenant.memberships.map((m) => (
              <tr key={m.id}>
                <td className="px-4 py-2.5 font-medium">{m.user.name}</td>
                <td className="px-4 py-2.5 font-mono text-xs">{m.user.email}</td>
                <td className="px-4 py-2.5 text-xs">{m.role.name}</td>
                <td className="px-4 py-2.5 text-xs">{m.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
