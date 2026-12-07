import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BackofficeShell } from "@/components/backoffice/backoffice-shell";
import { BackofficeTenantsManager } from "@/components/backoffice/backoffice-tenants-manager";
import { getCurrentAuthContext } from "@/modules/auth/service";
import { listBackofficeTenants } from "@/modules/backoffice/service";
import { getPlatformLeadById } from "@/modules/saas/leads-service";

async function BackofficeTenantsContent({
  searchParams,
}: {
  searchParams: Promise<{ fromLead?: string }>;
}) {
  const [auth, params] = await Promise.all([getCurrentAuthContext(), searchParams]);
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
            Somente administradores da plataforma podem gerenciar tenants.
          </p>
          <Link
            href="/admin"
            className="inline-block rounded-md bg-[#241F21] px-4 py-2 text-xs font-bold uppercase text-white"
          >
            Voltar ao Painel CMS
          </Link>
        </div>
      </main>
    );
  }

  const [tenants, sourceLead] = await Promise.all([
    listBackofficeTenants(),
    params.fromLead ? getPlatformLeadById(params.fromLead) : Promise.resolve(null),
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
        activeTenantId={auth.tenantId}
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
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-[#5C5C5C]">Carregando...</div>
      }
    >
      <BackofficeTenantsContent searchParams={searchParams} />
    </Suspense>
  );
}
