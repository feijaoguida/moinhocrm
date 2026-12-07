import Link from "next/link";
import { Suspense } from "react";
import { BackofficeShell } from "@/components/backoffice/backoffice-shell";
import { SaasLandingEditor } from "@/components/backoffice/saas-landing-editor";
import { requireBackofficePageAuth } from "@/modules/backoffice/page-guard";
import { getBackofficeLandingConfig } from "@/modules/saas/landing-service";

async function BackofficeLandingContent() {
  const gate = await requireBackofficePageAuth();
  if (gate.status === "forbidden") {
    return (
      <main className="mx-auto max-w-xl px-6 py-20 text-center">
        <div className="space-y-4 rounded-xl border border-red-200 bg-white p-8">
          <h1 className="font-display text-2xl font-bold uppercase text-red-700">
            Acesso Restrito
          </h1>
          <p className="text-sm text-[var(--platform-text-secondary,#475569)]">
            Somente administradores da plataforma podem editar a landing page do sistema.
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
  const landing = await getBackofficeLandingConfig();

  return (
    <BackofficeShell
      userName={auth.name}
      userEmail={auth.email}
      title="Landing Page da Plataforma"
      description="Edite os textos institucionais, recursos e FAQ exibidos na página inicial raiz (/)."
    >
      <SaasLandingEditor
        initialContent={landing.content}
        initialCustomized={landing.isCustomized}
      />
    </BackofficeShell>
  );
}

export default function BackofficeLandingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-[var(--platform-text-secondary,#475569)]">
          Carregando...
        </div>
      }
    >
      <BackofficeLandingContent />
    </Suspense>
  );
}
