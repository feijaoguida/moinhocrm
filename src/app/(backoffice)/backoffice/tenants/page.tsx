import Link from "next/link";
import { Suspense } from "react";
import { BackofficeShell } from "@/components/backoffice/backoffice-shell";
import { BackofficeTenantsManager } from "@/components/backoffice/backoffice-tenants-manager";
import { requireBackofficePageAuth } from "@/modules/backoffice/page-guard";
import { listBackofficeTenants } from "@/modules/backoffice/service";
import { listActivePublicPlans } from "@/modules/plans/service";
import { getPlatformLeadById } from "@/modules/saas/leads-service";

async function BackofficeTenantsContent({
  searchParams,
}: {
  searchParams: Promise<{ fromLead?: string }>;
}) {
  const [gate, params] = await Promise.all([requireBackofficePageAuth(), searchParams]);
  if (gate.status === "forbidden") {
    return (
      <main className="mx-auto max-w-xl px-6 py-20 text-center">
        <div className="space-y-4 rounded-xl border border-red-200 bg-white p-8">
          <h1 className="font-display text-2xl font-bold uppercase text-red-700">
            Acesso Restrito
          </h1>
          <p className="text-sm text-[var(--platform-text-secondary,#475569)]">
            Somente administradores da plataforma podem gerenciar tenants.
          </p>
          <Link
            href="/"
            className="inline-block rounded-md bg-[var(--platform-primary,#11182E)] px-4 py-2 text-xs font-bold uppercase text-white"
          >
            Voltar ao início
          </Link>
        </div>
      </main>
    );
  }
  const { auth } = gate;

  const [tenants, sourceLead, plans] = await Promise.all([
    listBackofficeTenants(),
    params.fromLead ? getPlatformLeadById(params.fromLead) : Promise.resolve(null),
    listActivePublicPlans(),
  ]);

  return (
    <BackofficeShell
      userName={auth.name}
      userEmail={auth.email}
      title="Tenants da Plataforma"
      description="Crie clientes, provisione administradores iniciais e controle o status de operação."
    >
      <BackofficeTenantsManager
        initialTenants={tenants}
        plans={plans}
        activeTenantId={auth.impersonatedTenantId}
        prefillFromLead={
          sourceLead
            ? {
                leadId: sourceLead.id,
                company: sourceLead.company || sourceLead.name,
                adminName: sourceLead.name,
                adminEmail: sourceLead.email,
                planKey: sourceLead.desiredPlan || "starter",
              }
            : null
        }
      />
    </BackofficeShell>
  );
}

export default function BackofficeTenantsPage({
  searchParams,
}: {
  searchParams: Promise<{ fromLead?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-[var(--platform-text-secondary,#475569)]">
          Carregando...
        </div>
      }
    >
      <BackofficeTenantsContent searchParams={searchParams} />
    </Suspense>
  );
}
