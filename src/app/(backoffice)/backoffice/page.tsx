import Link from "next/link";
import { Suspense } from "react";
import { BackofficeShell } from "@/components/backoffice/backoffice-shell";
import { requireBackofficePageAuth } from "@/modules/backoffice/page-guard";
import { getBackofficeOverview } from "@/modules/backoffice/service";

function MetricCard({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--platform-text-secondary,#475569)]">
        {label}
      </p>
      <p className="mt-2 font-display text-3xl font-bold text-[var(--platform-on-surface,#11182E)] tabular-nums">
        {value}
      </p>
      {hint ? (
        <p className="mt-1 text-xs text-[var(--platform-text-secondary,#475569)]">{hint}</p>
      ) : null}
    </div>
  );
}

async function BackofficeDashboardContent() {
  const gate = await requireBackofficePageAuth();
  if (gate.status === "forbidden") {
    return (
      <main className="mx-auto max-w-xl px-6 py-20 text-center">
        <div className="space-y-4 rounded-xl border border-red-200 bg-white p-8">
          <h1 className="font-display text-2xl font-bold uppercase text-red-700">
            Acesso Restrito
          </h1>
          <p className="text-sm text-[var(--platform-text-secondary,#475569)]">
            O Backoffice SaaS é exclusivo para administradores da plataforma (Super Admin).
          </p>
          <Link
            href="/"
            className="inline-block rounded-md bg-[var(--platform-primary,#11182E)] px-4 py-2 text-xs font-bold uppercase text-[var(--platform-on-primary,#FFFFFF)]"
          >
            Voltar ao início
          </Link>
        </div>
      </main>
    );
  }
  const { auth } = gate;

  const overview = await getBackofficeOverview();

  return (
    <BackofficeShell
      userName={auth.name}
      userEmail={auth.email}
      title="Visão Geral SaaS"
      description="Monitoramento da plataforma multi-tenant, provisionamento de clientes e status de domínios."
    >
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-5">
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--platform-on-surface,#11182E)]">
            Onboarding rápido de clientes
          </h2>
          <p className="text-sm text-[var(--platform-text-secondary,#475569)]">
            Cadastre novos tenants com usuário administrador inicial e página inicial publicada
            automaticamente.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/backoffice/leads"
            className="rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--platform-on-surface,#11182E)] hover:bg-[var(--platform-surface-alt,#F5F7FB)]"
          >
            Leads SaaS ({overview.metrics.platformLeadsNew} novo(s))
          </Link>
          <Link
            href="/backoffice/tenants"
            className="rounded-md bg-[var(--platform-action,#2563EB)] px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--platform-on-action,#FFFFFF)] hover:opacity-90"
          >
            + Provisionar Novo Tenant
          </Link>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <MetricCard
          label="Tenants Ativos"
          value={overview.metrics.tenantsActive}
          hint={`${overview.metrics.tenantsSuspended} suspenso(s) · ${overview.metrics.tenantsTotal} total`}
        />
        <MetricCard
          label="Leads Comerciais SaaS"
          value={overview.metrics.platformLeadsTotal}
          hint={`${overview.metrics.platformLeadsNew} aguardando contato`}
        />
        <MetricCard
          label="Domínios Ativos"
          value={overview.metrics.domainsActive}
          hint={`${overview.metrics.domainsPending} aguardando DNS`}
        />
        <MetricCard
          label="Páginas & Produtos"
          value={overview.metrics.pagesTotal + overview.metrics.productsTotal}
          hint={`${overview.metrics.pagesTotal} páginas · ${overview.metrics.productsTotal} produtos`}
        />
        <MetricCard
          label="Leads de Clientes"
          value={overview.metrics.leadsTotal}
          hint={`${overview.metrics.usersTotal} usuários na plataforma`}
        />
      </section>

      <section className="overflow-hidden rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white">
        <div className="flex items-center justify-between border-b border-[var(--platform-outline,#DCE3F1)] bg-[var(--platform-surface-alt,#F5F7FB)] px-5 py-3.5">
          <h2 className="font-display text-base font-bold text-[var(--platform-on-surface,#11182E)]">
            Tenants Recentes
          </h2>
          <Link
            href="/backoffice/tenants"
            className="text-xs font-semibold text-[var(--platform-action,#2563EB)] hover:underline"
          >
            Ver todos →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--platform-outline,#DCE3F1)] bg-[var(--platform-surface-alt,#F5F7FB)] text-xs uppercase text-[var(--platform-text-secondary,#475569)]">
              <tr>
                <th className="px-4 py-3">Empresa / Slug</th>
                <th className="px-4 py-3">Acesso Imediato</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Uso</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--platform-outline,#DCE3F1)]">
              {overview.recentTenants.map((tenant) => (
                <tr key={tenant.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[var(--platform-on-surface,#11182E)]">
                      {tenant.name}
                    </p>
                    <p className="font-mono text-xs text-[var(--platform-text-secondary,#475569)]">
                      {tenant.slug}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--platform-text-secondary,#475569)]">
                    <p>{tenant.accessUrls.pathUrl}</p>
                    {tenant.accessUrls.primaryCustomDomainUrl ? (
                      <p className="text-[var(--platform-on-surface,#11182E)]">
                        {tenant.accessUrls.primaryCustomDomainUrl}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        tenant.status === "ACTIVE"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {tenant.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--platform-text-secondary,#475569)]">
                    {tenant._count.pages} pág. · {tenant._count.products} prod. ·{" "}
                    {tenant._count.leads} leads
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/backoffice/tenants/${tenant.id}`}
                      className="rounded border border-[var(--platform-outline,#DCE3F1)] px-3 py-1 text-xs font-semibold text-[var(--platform-on-surface,#11182E)] hover:bg-[var(--platform-surface-alt,#F5F7FB)]"
                    >
                      Gerenciar →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </BackofficeShell>
  );
}

export default function BackofficeDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-[var(--platform-text-secondary,#475569)]">
          Carregando...
        </div>
      }
    >
      <BackofficeDashboardContent />
    </Suspense>
  );
}
