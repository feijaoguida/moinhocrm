"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type {
  DomainRow,
  DomainVerificationPayload,
  TenantAccessUrlsView,
} from "@/components/admin/domains-manager";
import { ThemeTokensEditor } from "@/components/shared/theme-tokens-editor";
import { getDefaultPlatformPlans, type PlatformPlanView } from "@/modules/plans/service";
import { THEME_DEFINITIONS, type ThemeKey } from "@/modules/themes/registry";
import type { ThemeTokensInput } from "@/modules/themes/tokens";

export interface BackofficeTenantDetailData {
  id: string;
  name: string;
  slug: string;
  status: string;
  planKey: string;
  allowCustomDomains: boolean;
  locale: string;
  timezone: string;
  themeKey: ThemeKey;
  themeTokens: ThemeTokensInput | null;
  vercelMode: "mock" | "live";
  accessUrls: TenantAccessUrlsView;
  domains: DomainRow[];
  roles: Array<{
    id: string;
    key: string;
    name: string;
  }>;
  memberships: Array<{
    id: string;
    status: string;
    role: { id: string; key: string; name: string };
    user: {
      id: string;
      name: string;
      email: string;
      isActive: boolean;
      isPlatformAdmin: boolean;
      lastLoginAt?: string | null;
    };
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
  plans,
  activeTenantId = null,
}: {
  initialTenant: BackofficeTenantDetailData;
  plans?: PlatformPlanView[];
  activeTenantId?: string | null;
}) {
  const effectivePlans = plans && plans.length > 0 ? plans : getDefaultPlatformPlans();
  const hasCurrentPlan = effectivePlans.some((p) => p.key === initialTenant.planKey);
  const router = useRouter();
  const [tenant, setTenant] = useState<BackofficeTenantDetailData>(initialTenant);
  const [name, setName] = useState(initialTenant.name);
  const [slug, setSlug] = useState(initialTenant.slug);
  const [status, setStatus] = useState(initialTenant.status);
  const [planKey, setPlanKey] = useState(initialTenant.planKey);
  const [locale, setLocale] = useState(initialTenant.locale);
  const [timezone, setTimezone] = useState(initialTenant.timezone);
  const [allowCustomDomains, setAllowCustomDomains] = useState(initialTenant.allowCustomDomains);
  const [themeKey, setThemeKey] = useState<ThemeKey>(
    initialTenant.themeKey ?? "industrial-default",
  );
  const [themeTokens, setThemeTokens] = useState<ThemeTokensInput>(initialTenant.themeTokens ?? {});

  const [newHostname, setNewHostname] = useState("");
  const [isPrimaryDomain, setIsPrimaryDomain] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [addingDomain, setAddingDomain] = useState(false);
  const [verifyingDomainId, setVerifyingDomainId] = useState<string | null>(null);

  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRoleId, setNewUserRoleId] = useState(initialTenant.roles[0]?.id ?? "");
  const [creatingUser, setCreatingUser] = useState(false);
  const [busyMembershipId, setBusyMembershipId] = useState<string | null>(null);
  const [passwordEditMembershipId, setPasswordEditMembershipId] = useState<string | null>(null);
  const [passwordEditValue, setPasswordEditValue] = useState("");

  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState("");
  const [deletingTenant, setDeletingTenant] = useState(false);

  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function refresh() {
    const res = await fetch(`/api/backoffice/tenants/${tenant.id}`);
    if (res.ok) {
      const body = (await res.json()) as { tenant: BackofficeTenantDetailData };
      setTenant(body.tenant);
      setName(body.tenant.name);
      setSlug(body.tenant.slug);
      setStatus(body.tenant.status);
      setPlanKey(body.tenant.planKey);
      setLocale(body.tenant.locale);
      setTimezone(body.tenant.timezone);
      setAllowCustomDomains(body.tenant.allowCustomDomains);
      setThemeKey(body.tenant.themeKey ?? "industrial-default");
      setThemeTokens(body.tenant.themeTokens ?? {});
      if (!body.tenant.roles.some((r) => r.id === newUserRoleId)) {
        setNewUserRoleId(body.tenant.roles[0]?.id ?? "");
      }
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
        body: JSON.stringify({
          name,
          slug,
          status,
          planKey,
          allowCustomDomains,
          locale,
          timezone,
          themeKey,
          themeTokens: Object.keys(themeTokens).length > 0 ? themeTokens : null,
        }),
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
    const body = (await res.json().catch(() => null)) as {
      redirectUrl?: string;
      error?: { message?: string };
    } | null;
    if (!res.ok) {
      setErrorMessage(body?.error?.message ?? "Erro ao acessar admin do tenant.");
      return;
    }
    router.push(body?.redirectUrl ?? `/${tenant.slug}/admin`);
    router.refresh();
  }

  async function handleCreateUser(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setErrorMessage(null);
    setCreatingUser(true);
    try {
      const res = await fetch(`/api/backoffice/tenants/${tenant.id}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newUserName,
          email: newUserEmail,
          password: newUserPassword,
          roleId: newUserRoleId,
        }),
      });
      const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Não foi possível criar o usuário no tenant.");
        return;
      }
      setNewUserName("");
      setNewUserEmail("");
      setNewUserPassword("");
      setMessage("Usuário adicionado ao tenant.");
      await refresh();
    } finally {
      setCreatingUser(false);
    }
  }

  async function handleUpdateMembership(
    membershipId: string,
    patch: { roleId?: string; status?: "ACTIVE" | "SUSPENDED"; password?: string },
  ) {
    setMessage(null);
    setErrorMessage(null);
    setBusyMembershipId(membershipId);
    try {
      const res = await fetch(`/api/backoffice/tenants/${tenant.id}/users/${membershipId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Não foi possível atualizar o usuário.");
        return;
      }
      setPasswordEditMembershipId(null);
      setPasswordEditValue("");
      setMessage("Usuário do tenant atualizado.");
      await refresh();
    } finally {
      setBusyMembershipId(null);
    }
  }

  async function handleDeleteMembership(membershipId: string, userEmail: string) {
    if (!window.confirm(`Remover o usuário "${userEmail}" deste tenant?`)) return;
    setMessage(null);
    setErrorMessage(null);
    setBusyMembershipId(membershipId);
    try {
      const res = await fetch(`/api/backoffice/tenants/${tenant.id}/users/${membershipId}`, {
        method: "DELETE",
      });
      const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Não foi possível remover o usuário.");
        return;
      }
      setMessage("Usuário removido do tenant.");
      await refresh();
    } finally {
      setBusyMembershipId(null);
    }
  }

  async function handleDeleteTenant(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setErrorMessage(null);
    setDeletingTenant(true);
    try {
      const res = await fetch(`/api/backoffice/tenants/${tenant.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmSlug: confirmDeleteSlug }),
      });
      const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Não foi possível excluir o tenant.");
        return;
      }
      router.push("/backoffice/tenants");
      router.refresh();
    } finally {
      setDeletingTenant(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/backoffice/tenants"
          className="text-xs font-semibold uppercase tracking-wide text-[var(--platform-text-secondary,#475569)] hover:text-[var(--platform-on-surface,#11182E)]"
        >
          ← Voltar para Tenants
        </Link>
        {tenant.status === "ACTIVE" ? (
          <button
            type="button"
            onClick={() => void handleEnterAdmin()}
            className="rounded-md bg-[var(--platform-primary,#11182E)] px-4 py-2 text-xs font-bold uppercase text-white hover:opacity-90"
          >
            Acessar Admin em Modo Suporte →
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
        <div className="rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
            URL Path
          </p>
          <a
            href={tenant.accessUrls.pathUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 block break-all font-mono text-xs font-bold text-[var(--platform-action,#2563EB)] underline"
          >
            {tenant.accessUrls.pathUrl}
          </a>
        </div>
        <div className="rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
            Subdomínio SaaS
          </p>
          <p className="mt-1 break-all font-mono text-xs font-semibold text-[var(--platform-on-surface,#11182E)]">
            {tenant.accessUrls.subdomainUrl ?? "Indisponível em *.vercel.app"}
          </p>
        </div>
        <div className="rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
            Uso de Conteúdo
          </p>
          <p className="mt-1 text-xs font-semibold text-[var(--platform-on-surface,#11182E)]">
            {tenant._count.pages} páginas · {tenant._count.products} produtos ·{" "}
            {tenant._count.articles} artigos · {tenant._count.leads} leads
          </p>
        </div>
      </section>

      <form
        onSubmit={handleSaveSettings}
        className="space-y-4 rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-6"
      >
        <h2 className="font-display text-base font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
          Configurações SaaS & Capacidades
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Nome
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Slug
            </label>
            <input
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Status
            </label>
            <select
              value={status}
              disabled={tenant.id === activeTenantId}
              onChange={(e) => setStatus(e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-white px-3 py-2 text-sm disabled:opacity-60"
            >
              <option value="ACTIVE">ACTIVE (Ativo)</option>
              <option value="SUSPENDED">SUSPENDED (Suspenso)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Plano SaaS
            </label>
            <select
              value={planKey}
              onChange={(e) => setPlanKey(e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-white px-3 py-2 text-sm"
            >
              {!hasCurrentPlan ? <option value={planKey}>{planKey} (atual)</option> : null}
              {effectivePlans.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.name} ({p.key})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Locale
            </label>
            <input
              required
              value={locale}
              onChange={(e) => setLocale(e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Timezone
            </label>
            <input
              required
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Tema Base do Site
            </label>
            <select
              value={themeKey}
              onChange={(e) => setThemeKey(e.target.value as ThemeKey)}
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-white px-3 py-2 text-sm"
            >
              {Object.values(THEME_DEFINITIONS).map((def) => (
                <option key={def.key} value={def.key}>
                  {def.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <ThemeTokensEditor themeKey={themeKey} tokens={themeTokens} onChange={setThemeTokens} />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--platform-on-surface,#11182E)]">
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
            className="rounded-md bg-[var(--platform-action,#2563EB)] px-4 py-2 text-xs font-bold uppercase text-[var(--platform-on-action,#FFFFFF)] hover:opacity-90 disabled:opacity-60"
          >
            {savingSettings ? "Salvando..." : "Salvar Alterações"}
          </button>
        </div>
      </form>

      <section className="space-y-4 rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
            Domínios do Tenant ({tenant.domains.length})
          </h2>
          <span className="rounded-full bg-[var(--platform-surface-alt,#F5F7FB)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--platform-text-secondary,#475569)]">
            Vercel DNS: {tenant.vercelMode === "live" ? "Live" : "Simulado"}
          </span>
        </div>

        <form onSubmit={handleAddDomain} className="flex flex-wrap items-end gap-3">
          <div className="min-w-[240px] flex-1">
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Adicionar Domínio
            </label>
            <input
              required
              value={newHostname}
              onChange={(e) => setNewHostname(e.target.value)}
              placeholder="ex: empresa1.com.br"
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 font-mono text-sm"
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
            className="rounded-md bg-[var(--platform-primary,#11182E)] px-4 py-2 text-xs font-bold uppercase text-white hover:opacity-90 disabled:opacity-60"
          >
            {addingDomain ? "Registrando..." : "+ Adicionar"}
          </button>
        </form>

        <div className="space-y-2">
          {tenant.domains.map((d) => (
            <div
              key={d.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-[var(--platform-surface-alt,#F5F7FB)] px-4 py-3"
            >
              <div>
                <p className="font-mono text-sm font-bold text-[var(--platform-on-surface,#11182E)]">
                  {d.hostname}{" "}
                  <span className="ml-1 rounded bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--platform-text-secondary,#475569)]">
                    {d.status}
                  </span>
                </p>
                {d.verificationJson?.dnsRecords?.length ? (
                  <p className="mt-1 font-mono text-[11px] text-[var(--platform-text-secondary,#475569)]">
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
                  className="rounded border border-[var(--platform-action,#2563EB)] bg-[var(--platform-action,#2563EB)]/10 px-3 py-1 text-xs font-bold text-[var(--platform-action,#2563EB)]"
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

      <section className="space-y-4 overflow-hidden rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
            Usuários do Tenant ({tenant.memberships.length})
          </h2>
          <span className="text-xs text-[var(--platform-text-secondary,#475569)]">
            Super Admins globais da plataforma não pertencem a tenants.
          </span>
        </div>

        <form
          onSubmit={handleCreateUser}
          className="grid gap-3 rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-[var(--platform-surface-alt,#F5F7FB)] p-4 sm:grid-cols-5"
        >
          <div>
            <label className="block text-[11px] font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Nome
            </label>
            <input
              required
              value={newUserName}
              onChange={(e) => setNewUserName(e.target.value)}
              placeholder="Nome completo"
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-white px-2.5 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              E-mail
            </label>
            <input
              required
              type="email"
              value={newUserEmail}
              onChange={(e) => setNewUserEmail(e.target.value)}
              placeholder="usuario@empresa.com.br"
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-white px-2.5 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Senha Inicial
            </label>
            <input
              required
              type="password"
              minLength={8}
              value={newUserPassword}
              onChange={(e) => setNewUserPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-white px-2.5 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Papel
            </label>
            <select
              required
              value={newUserRoleId}
              onChange={(e) => setNewUserRoleId(e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-white px-2.5 py-1.5 text-sm"
            >
              {tenant.roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={creatingUser || !newUserRoleId}
              className="w-full rounded-md bg-[var(--platform-primary,#11182E)] px-3 py-2 text-xs font-bold uppercase text-white hover:opacity-90 disabled:opacity-60"
            >
              {creatingUser ? "Criando..." : "+ Adicionar Usuário"}
            </button>
          </div>
        </form>

        <div className="overflow-x-auto rounded-md border border-[var(--platform-outline,#DCE3F1)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--platform-outline,#DCE3F1)] bg-[var(--platform-surface-alt,#F5F7FB)] text-xs uppercase text-[var(--platform-text-secondary,#475569)]">
              <tr>
                <th className="px-4 py-2.5">Nome</th>
                <th className="px-4 py-2.5">E-mail</th>
                <th className="px-4 py-2.5">Papel</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--platform-outline,#DCE3F1)]">
              {tenant.memberships.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-2.5 font-medium">{m.user.name}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">{m.user.email}</td>
                  <td className="px-4 py-2.5 text-xs">
                    <select
                      aria-label={`Papel de ${m.user.email}`}
                      value={m.role.id}
                      disabled={busyMembershipId === m.id}
                      onChange={(e) =>
                        void handleUpdateMembership(m.id, { roleId: e.target.value })
                      }
                      className="rounded border border-[var(--platform-outline,#DCE3F1)] bg-white px-2 py-1 text-xs"
                    >
                      {tenant.roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-2.5 text-xs">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${
                        m.status === "ACTIVE"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {m.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right text-xs">
                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        disabled={busyMembershipId === m.id}
                        onClick={() =>
                          void handleUpdateMembership(m.id, {
                            status: m.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
                          })
                        }
                        className="rounded border border-[var(--platform-outline,#DCE3F1)] px-2 py-1 font-semibold text-[var(--platform-on-surface,#11182E)] hover:bg-[var(--platform-surface-alt,#F5F7FB)]"
                      >
                        {m.status === "ACTIVE" ? "Suspender" : "Reativar"}
                      </button>
                      {passwordEditMembershipId === m.id ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="password"
                            minLength={8}
                            value={passwordEditValue}
                            onChange={(e) => setPasswordEditValue(e.target.value)}
                            placeholder="Nova senha"
                            className="w-28 rounded border border-[var(--platform-outline,#DCE3F1)] px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            disabled={busyMembershipId === m.id || passwordEditValue.length < 8}
                            onClick={() =>
                              void handleUpdateMembership(m.id, { password: passwordEditValue })
                            }
                            className="rounded bg-[var(--platform-primary,#11182E)] px-2 py-1 font-semibold text-white disabled:opacity-50"
                          >
                            Salvar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPasswordEditMembershipId(null);
                              setPasswordEditValue("");
                            }}
                            className="rounded border border-[var(--platform-outline,#DCE3F1)] px-2 py-1"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setPasswordEditMembershipId(m.id);
                            setPasswordEditValue("");
                          }}
                          className="rounded border border-[var(--platform-outline,#DCE3F1)] px-2 py-1 font-semibold text-[var(--platform-on-surface,#11182E)] hover:bg-[var(--platform-surface-alt,#F5F7FB)]"
                        >
                          Nova Senha
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyMembershipId === m.id}
                        onClick={() => void handleDeleteMembership(m.id, m.user.email)}
                        className="rounded border border-red-200 px-2 py-1 font-semibold text-red-700 hover:bg-red-50"
                      >
                        Remover
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {tenant.memberships.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-6 text-center text-xs text-[var(--platform-text-secondary,#475569)]"
                  >
                    Nenhum usuário vinculado a este tenant.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-red-200 bg-red-50/40 p-6">
        <div>
          <h2 className="font-display text-base font-bold uppercase text-red-800">
            Zona de Perigo — Excluir Tenant
          </h2>
          <p className="mt-1 text-xs text-red-700">
            Remove permanentemente o tenant, páginas, catálogo, artigos, leads, mídia, domínios e
            usuários exclusivos deste domínio.
          </p>
        </div>

        <form onSubmit={handleDeleteTenant} className="flex flex-wrap items-end gap-3">
          <div className="min-w-[260px] flex-1">
            <label className="block text-xs font-semibold uppercase text-red-800">
              Confirme digitando o slug &quot;{tenant.slug}&quot;
            </label>
            <input
              required
              value={confirmDeleteSlug}
              onChange={(e) => setConfirmDeleteSlug(e.target.value)}
              placeholder={tenant.slug}
              className="mt-1 w-full rounded-md border border-red-300 bg-white px-3 py-2 font-mono text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={deletingTenant || confirmDeleteSlug !== tenant.slug}
            className="rounded-md bg-red-700 px-4 py-2 text-xs font-bold uppercase text-white hover:bg-red-800 disabled:opacity-50"
          >
            {deletingTenant ? "Excluindo..." : "Excluir Tenant Permanentemente"}
          </button>
        </form>
      </section>
    </div>
  );
}
