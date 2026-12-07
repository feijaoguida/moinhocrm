"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { TenantAccessUrlsView } from "@/components/admin/domains-manager";
import { getDefaultPlatformPlans, type PlatformPlanView } from "@/modules/plans/service";

export interface BackofficeTenantRow {
  id: string;
  name: string;
  slug: string;
  status: string;
  planKey: string;
  allowCustomDomains: boolean;
  domains: Array<{ id: string; hostname: string; isPrimary: boolean; status: string }>;
  admins: Array<{ id: string; name: string; email: string }>;
  _count: { memberships: number; pages: number; products: number; leads: number };
  accessUrls: TenantAccessUrlsView;
}

interface ProvisionSuccessResult {
  tenant: { id: string; name: string; slug: string };
  adminUser: { email: string; name: string; isNewUser: boolean };
  generatedPassword: string | null;
  accessUrls: TenantAccessUrlsView;
}

export interface TenantPrefillFromLead {
  leadId: string;
  company: string;
  adminName: string;
  adminEmail: string;
  planKey: string;
}

export function BackofficeTenantsManager({
  initialTenants,
  plans,
  activeTenantId = null,
  prefillFromLead = null,
}: {
  initialTenants: BackofficeTenantRow[];
  plans?: PlatformPlanView[];
  activeTenantId?: string | null;
  prefillFromLead?: TenantPrefillFromLead | null;
}) {
  const effectivePlans = plans && plans.length > 0 ? plans : getDefaultPlatformPlans();
  const router = useRouter();
  const [tenants, setTenants] = useState<BackofficeTenantRow[]>(initialTenants);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "ACTIVE" | "SUSPENDED">("");

  const [name, setName] = useState(prefillFromLead?.company ?? "");
  const [slug, setSlug] = useState("");
  const [adminName, setAdminName] = useState(prefillFromLead?.adminName ?? "");
  const [adminEmail, setAdminEmail] = useState(prefillFromLead?.adminEmail ?? "");
  const [adminPassword, setAdminPassword] = useState("");
  const [primaryHostname, setPrimaryHostname] = useState("");
  const [allowCustomDomains, setAllowCustomDomains] = useState(true);
  const [createStarterHome, setCreateStarterHome] = useState(true);
  const [sourcePlatformLeadId, setSourcePlatformLeadId] = useState<string | null>(
    prefillFromLead?.leadId ?? null,
  );
  const [planKey, setPlanKey] = useState(
    prefillFromLead?.planKey || effectivePlans[0]?.key || "starter",
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyTenantId, setBusyTenantId] = useState<string | null>(null);
  const [provisionResult, setProvisionResult] = useState<ProvisionSuccessResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function refresh(nextSearch = search, nextStatus = statusFilter) {
    const params = new URLSearchParams();
    if (nextSearch.trim()) params.set("search", nextSearch.trim());
    if (nextStatus) params.set("status", nextStatus);
    const qs = params.toString();
    const res = await fetch(`/api/backoffice/tenants${qs ? `?${qs}` : ""}`);
    if (res.ok) {
      const body = (await res.json()) as { tenants: BackofficeTenantRow[] };
      setTenants(body.tenants);
    }
    router.refresh();
  }

  async function handleProvision(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setProvisionResult(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/backoffice/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug: slug.trim() || undefined,
          adminName,
          adminEmail,
          adminPassword: adminPassword.trim() || undefined,
          primaryHostname: primaryHostname.trim() || undefined,
          allowCustomDomains,
          createStarterHome,
          planKey,
          ...(sourcePlatformLeadId ? { sourcePlatformLeadId } : {}),
        }),
      });
      const body = (await res.json().catch(() => null)) as
        (ProvisionSuccessResult & { error?: { message?: string } }) | null;

      if (!res.ok || !body?.tenant) {
        setErrorMessage(body?.error?.message ?? "Não foi possível provisionar o tenant.");
        return;
      }

      setProvisionResult(body);
      setName("");
      setSlug("");
      setAdminName("");
      setAdminEmail("");
      setSourcePlatformLeadId(null);
      setAdminPassword("");
      setPrimaryHostname("");
      await refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleToggleStatus(tenant: BackofficeTenantRow) {
    const nextStatus = tenant.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    if (
      nextStatus === "SUSPENDED" &&
      !window.confirm(
        `Suspender "${tenant.name}"? O site público sairá do ar e sessões ativas serão encerradas.`,
      )
    ) {
      return;
    }

    setErrorMessage(null);
    setBusyTenantId(tenant.id);
    try {
      const res = await fetch(`/api/backoffice/tenants/${tenant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Não foi possível alterar o status.");
        return;
      }
      await refresh();
    } finally {
      setBusyTenantId(null);
    }
  }

  async function handleEnterAdmin(tenantId: string) {
    setErrorMessage(null);
    setBusyTenantId(tenantId);
    try {
      const res = await fetch(`/api/backoffice/tenants/${tenantId}/enter`, {
        method: "POST",
      });
      const body = (await res.json().catch(() => null)) as {
        redirectUrl?: string;
        error?: { message?: string };
      } | null;
      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Não foi possível entrar no admin deste tenant.");
        return;
      }
      router.push(body?.redirectUrl ?? "/backoffice");
      router.refresh();
    } finally {
      setBusyTenantId(null);
    }
  }

  return (
    <div className="space-y-6">
      {errorMessage ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">
          {errorMessage}
        </p>
      ) : null}

      {provisionResult ? (
        <div className="space-y-2 rounded-lg border border-emerald-300 bg-emerald-50 p-5 text-sm text-emerald-950">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold uppercase">
              Tenant &ldquo;{provisionResult.tenant.name}&rdquo; provisionado com sucesso!
            </h2>
            <Link
              href={`/backoffice/tenants/${provisionResult.tenant.id}`}
              className="rounded border border-emerald-700 px-3 py-1 text-xs font-bold uppercase hover:bg-emerald-100"
            >
              Gerenciar detalhes →
            </Link>
          </div>
          <p className="text-xs">
            <strong>URL imediata (Path):</strong>{" "}
            <a
              href={provisionResult.accessUrls.pathUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono underline"
            >
              {provisionResult.accessUrls.pathUrl}
            </a>
          </p>
          {provisionResult.accessUrls.subdomainUrl ? (
            <p className="text-xs">
              <strong>Subdomínio SaaS:</strong>{" "}
              <span className="font-mono">{provisionResult.accessUrls.subdomainUrl}</span>
            </p>
          ) : null}
          <p className="text-xs">
            <strong>Administrador inicial:</strong> {provisionResult.adminUser.name} (
            <span className="font-mono">{provisionResult.adminUser.email}</span>)
            {provisionResult.adminUser.isNewUser
              ? ` — login em /${provisionResult.tenant.slug}/admin/login`
              : " — usuário já existente vinculado"}
          </p>
          {provisionResult.generatedPassword ? (
            <p className="rounded border border-emerald-400 bg-white px-3 py-2 font-mono text-xs font-bold">
              Senha temporária gerada: {provisionResult.generatedPassword}
            </p>
          ) : null}
        </div>
      ) : null}

      <form
        onSubmit={handleProvision}
        className="space-y-4 rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-6"
      >
        <div className="border-b border-[var(--platform-outline,#DCE3F1)] pb-3">
          <h2 className="font-display text-lg font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
            Cadastrar Novo Tenant (Empresa / Cliente)
          </h2>
          <p className="text-xs text-[var(--platform-text-secondary,#475569)]">
            O site já nasce acessível imediatamente via URL por path (ex.: /empresa1) ou subdomínio,
            sem exigir domínio próprio no cadastro inicial.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Nome da Empresa *
            </label>
            <input
              required
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ex: Indústria Alpha Ltda"
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Slug (URL /empresa)
            </label>
            <input
              name="slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="ex: empresa1 (vazio = automático)"
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Domínio Próprio (opcional)
            </label>
            <input
              name="primaryHostname"
              value={primaryHostname}
              onChange={(e) => setPrimaryHostname(e.target.value)}
              placeholder="ex: empresa1.com.br"
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Nome do Admin do Cliente *
            </label>
            <input
              required
              name="adminName"
              value={adminName}
              onChange={(e) => setAdminName(e.target.value)}
              placeholder="ex: João Silva"
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              E-mail do Admin do Cliente *
            </label>
            <input
              required
              type="email"
              name="adminEmail"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              placeholder="admin@empresa1.com.br"
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Senha Inicial (opcional)
            </label>
            <input
              type="password"
              name="adminPassword"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              placeholder="Vazio = gera senha temporária"
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Plano SaaS *
            </label>
            <select
              name="planKey"
              value={planKey}
              onChange={(e) => setPlanKey(e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-white px-3 py-2 text-sm"
            >
              {effectivePlans.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.name} ({p.key})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap gap-5 text-xs font-semibold text-[var(--platform-on-surface,#11182E)]">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={createStarterHome}
                onChange={(e) => setCreateStarterHome(e.target.checked)}
              />
              <span>Criar página inicial publicada (starter)</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={allowCustomDomains}
                onChange={(e) => setAllowCustomDomains(e.target.checked)}
              />
              <span>Permitir domínio próprio no painel do cliente</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-md bg-[var(--platform-action,#2563EB)] px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--platform-on-action,#FFFFFF)] hover:opacity-90 disabled:opacity-60"
          >
            {isSubmitting ? "Provisionando..." : "+ Criar Tenant e Admin"}
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome, slug ou domínio..."
          className="min-w-[240px] flex-1 rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-1.5 text-sm"
        />
        <select
          value={statusFilter}
          onChange={(e) => {
            const next = e.target.value as "" | "ACTIVE" | "SUSPENDED";
            setStatusFilter(next);
            void refresh(search, next);
          }}
          className="rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-white px-3 py-1.5 text-sm"
        >
          <option value="">Todos os status</option>
          <option value="ACTIVE">Somente Ativos</option>
          <option value="SUSPENDED">Somente Suspensos</option>
        </select>
        <button
          type="button"
          onClick={() => void refresh(search, statusFilter)}
          className="rounded-md border border-[var(--platform-primary,#11182E)] px-4 py-1.5 text-xs font-bold uppercase text-[var(--platform-on-surface,#11182E)] hover:bg-[var(--platform-surface-alt,#F5F7FB)]"
        >
          Filtrar
        </button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--platform-outline,#DCE3F1)] bg-[var(--platform-surface-alt,#F5F7FB)] text-xs uppercase text-[var(--platform-text-secondary,#475569)]">
            <tr>
              <th className="px-4 py-3">Empresa / Admin</th>
              <th className="px-4 py-3">URLs de Acesso</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Recursos</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--platform-outline,#DCE3F1)]">
            {tenants.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-[var(--platform-on-surface,#11182E)]">
                    {t.name}
                  </p>
                  <p className="font-mono text-xs text-[var(--platform-text-secondary,#475569)]">
                    /{t.slug}
                  </p>
                  {t.admins[0] ? (
                    <p className="mt-0.5 text-[11px] text-[var(--platform-text-secondary,#475569)]">
                      {t.admins[0].email}
                    </p>
                  ) : null}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-[var(--platform-text-secondary,#475569)]">
                  <p>{t.accessUrls.pathUrl}</p>
                  {t.domains.map((d) => (
                    <p key={d.id} className="text-[var(--platform-on-surface,#11182E)]">
                      {d.hostname} ({d.status})
                    </p>
                  ))}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      t.status === "ACTIVE"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {t.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-[var(--platform-text-secondary,#475569)]">
                  {t._count.pages} pág. · {t._count.products} prod. · {t._count.memberships} usr.
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex flex-wrap justify-end gap-1.5">
                    <Link
                      href={`/backoffice/tenants/${t.id}`}
                      className="rounded border border-[var(--platform-outline,#DCE3F1)] px-2.5 py-1 text-xs font-semibold text-[var(--platform-on-surface,#11182E)] hover:bg-[var(--platform-surface-alt,#F5F7FB)]"
                    >
                      Detalhes
                    </Link>
                    {t.status === "ACTIVE" ? (
                      <button
                        type="button"
                        disabled={busyTenantId === t.id}
                        onClick={() => void handleEnterAdmin(t.id)}
                        className="rounded border border-[var(--platform-primary,#11182E)] px-2.5 py-1 text-xs font-semibold text-[var(--platform-on-surface,#11182E)] hover:bg-[var(--platform-surface-alt,#F5F7FB)] disabled:opacity-60"
                      >
                        Entrar no Admin
                      </button>
                    ) : null}
                    {t.id !== activeTenantId ? (
                      <button
                        type="button"
                        disabled={busyTenantId === t.id}
                        onClick={() => void handleToggleStatus(t)}
                        className={`rounded border px-2.5 py-1 text-xs font-semibold disabled:opacity-60 ${
                          t.status === "ACTIVE"
                            ? "border-red-200 text-red-700 hover:bg-red-50"
                            : "border-emerald-200 text-emerald-800 hover:bg-emerald-50"
                        }`}
                      >
                        {t.status === "ACTIVE" ? "Suspender" : "Reativar"}
                      </button>
                    ) : null}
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
