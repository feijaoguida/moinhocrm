import Link from "next/link";
import { Suspense } from "react";
import { BackofficeLeadsManager } from "@/components/backoffice/backoffice-leads-manager";
import { BackofficeShell } from "@/components/backoffice/backoffice-shell";
import { requireBackofficePageAuth } from "@/modules/backoffice/page-guard";
import { listPlatformLeads } from "@/modules/saas/leads-service";

async function BackofficeLeadsContent() {
  const gate = await requireBackofficePageAuth();
  if (gate.status === "forbidden") {
    return (
      <main className="mx-auto max-w-xl px-6 py-20 text-center">
        <div className="space-y-4 rounded-xl border border-red-200 bg-white p-8">
          <h1 className="font-display text-2xl font-bold uppercase text-red-700">
            Acesso Restrito
          </h1>
          <p className="text-sm text-[var(--platform-text-secondary,#475569)]">
            Somente administradores da plataforma podem visualizar leads comerciais do SaaS.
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

  const leads = await listPlatformLeads();

  return (
    <BackofficeShell
      userName={auth.name}
      userEmail={auth.email}
      title="Leads Comerciais do SaaS"
      description="Solicitações de demonstração captadas na página raiz da RKSpace, isoladas dos leads dos clientes."
    >
      <BackofficeLeadsManager initialLeads={leads} />
    </BackofficeShell>
  );
}

export default function BackofficeLeadsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-[var(--platform-text-secondary,#475569)]">
          Carregando...
        </div>
      }
    >
      <BackofficeLeadsContent />
    </Suspense>
  );
}
