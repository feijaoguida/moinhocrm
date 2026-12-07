import Link from "next/link";
import { Suspense } from "react";
import { BackofficeErrorLogsManager } from "@/components/backoffice/backoffice-error-logs-manager";
import { BackofficeShell } from "@/components/backoffice/backoffice-shell";
import { requireBackofficePageAuth } from "@/modules/backoffice/page-guard";
import { listErrorLogs } from "@/modules/error-logs/service";

async function BackofficeLogsContent() {
  const gate = await requireBackofficePageAuth();
  if (gate.status === "forbidden") {
    return (
      <main className="mx-auto max-w-xl px-6 py-20 text-center">
        <div className="space-y-4 rounded-xl border border-red-200 bg-white p-8">
          <h1 className="font-display text-2xl font-bold uppercase text-red-700">
            Acesso Restrito
          </h1>
          <p className="text-sm text-[var(--platform-text-secondary,#475569)]">
            Somente administradores da plataforma podem visualizar logs de erros do sistema.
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
  const initialData = await listErrorLogs({ status: "open", page: 1, pageSize: 25 });

  return (
    <BackofficeShell
      userName={auth.name}
      userEmail={auth.email}
      title="Logs de Erros & Reciclagem"
      description="Monitoramento sanitizado de falhas de API, roteamento, SMTP e importação, com deduplicação e limpeza automática."
    >
      <BackofficeErrorLogsManager initialData={initialData} />
    </BackofficeShell>
  );
}

export default function BackofficeLogsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-[var(--platform-text-secondary,#475569)]">
          Carregando...
        </div>
      }
    >
      <BackofficeLogsContent />
    </Suspense>
  );
}
