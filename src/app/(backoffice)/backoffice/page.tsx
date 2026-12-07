import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BackofficeShell } from "@/components/backoffice/backoffice-shell";
import { getCurrentAuthContext } from "@/modules/auth/service";
import { getBackofficeOverview } from "@/modules/backoffice/service";

function MetricCard({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="rounded-lg border border-[#D4D6D9] bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#5C5C5C]">{label}</p>
      <p className="mt-2 font-display text-3xl font-bold text-[#241F21] tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-xs text-[#5C5C5C]">{hint}</p> : null}
    </div>
  );
}

async function BackofficeDashboardContent() {
  const auth = await getCurrentAuthContext();
  if (!auth) {
    redirect("/backoffice/login");
  }

  if (!auth.isPlatformAdmin) {
    return (
      <main className="mx-auto max-w-xl px-6 py-20 text-center">
        <div className="space-y-4 rounded-xl border border-red-200 bg-white p-8">
          <h1 className="font-display text-2xl font-bold uppercase text-red-700">
            Acesso Restrito
          </h1>
          <p className="text-sm text-[#5C5C5C]">
            O Backoffice SaaS é exclusivo para administradores da plataforma (Super Admin).
          </p>
          <Link
            href="/admin"
            className="inline-block rounded-md bg-[#241F21] px-4 py-2 text-xs font-bold uppercase text-white"
          >
            Voltar ao meu Painel CMS
          </Link>
        </div>
      </main>
    );
  }

  const overview = await getBackofficeOverview();

  return (
    <BackofficeShell
      userName={auth.name}
      userEmail={auth.email}
      title="Visão Geral SaaS"
      description="Monitoramento da plataforma multi-tenant, provisionamento de clientes e status de domínios."
    >
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#D4D6D9] bg-white p-5">
        <div>
          <h2 className="font-display text-lg font-bold uppercase text-[#241F21]">
            Onboarding rápido de clientes
          </h2>
          <p className="text-sm text-[#5C5C5C]">
            Cadastre novos tenants com usuário administrador inicial e página inicial publicada
            automaticamente.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/backoffice/leads"
            className="rounded-md border border-[#D4D6D9] bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-[#241F21] hover:bg-[#F2F3F4]"
          >
            Leads SaaS ({overview.metrics.platformLeadsNew} novo(s))
          </Link>
          <Link
            href="/backoffice/tenants"
            className="rounded-md bg-[#F58321] px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-[#241F21] hover:opacity-90"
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

      <section className="overflow-hidden rounded-lg border border-[#D4D6D9] bg-white">
        <div className="flex items-center justify-between border-b border-[#D4D6D9] bg-[#F9F9FA] px-5 py-3.5">
          <h2 className="font-display text-base font-bold uppercase text-[#241F21]">
            Tenants Recentes
          </h2>
          <Link
            href="/backoffice/tenants"
            className="text-xs font-semibold text-[#A34C00] hover:underline"
          >
            Ver todos →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#D4D6D9] bg-[#F2F3F4] text-xs uppercase text-[#5C5C5C]">
              <tr>
                <th className="px-4 py-3">Empresa / Slug</th>
                <th className="px-4 py-3">Acesso Imediato</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Uso</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4D6D9]">
              {overview.recentTenants.map((tenant) => (
                <tr key={tenant.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#241F21]">{tenant.name}</p>
                    <p className="font-mono text-xs text-[#5C5C5C]">{tenant.slug}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#5C5C5C]">
                    <p>{tenant.accessUrls.pathUrl}</p>
                    {tenant.accessUrls.primaryCustomDomainUrl ? (
                      <p className="text-[#241F21]">{tenant.accessUrls.primaryCustomDomainUrl}</p>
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
                  <td className="px-4 py-3 text-xs text-[#5C5C5C]">
                    {tenant._count.pages} pág. · {tenant._count.products} prod. ·{" "}
                    {tenant._count.leads} leads
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/backoffice/tenants/${tenant.id}`}
                      className="rounded border border-[#D4D6D9] px-3 py-1 text-xs font-semibold text-[#241F21] hover:bg-[#F2F3F4]"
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
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-[#5C5C5C]">Carregando...</div>
      }
    >
      <BackofficeDashboardContent />
    </Suspense>
  );
}
