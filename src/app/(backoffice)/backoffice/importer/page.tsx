import fs from "node:fs/promises";
import path from "node:path";
import Link from "next/link";
import { Suspense } from "react";
import { BackofficeShell } from "@/components/backoffice/backoffice-shell";
import { BackofficeSiteImporter } from "@/components/backoffice/backoffice-site-importer";
import { prisma } from "@/lib/prisma";
import { requireBackofficePageAuth } from "@/modules/backoffice/page-guard";

async function loadImporterDocs() {
  const docsDir = path.join(process.cwd(), "docs");
  const [specMarkdown, promptMarkdown] = await Promise.all([
    fs
      .readFile(path.join(docsDir, "importador-sites-especificacao.md"), "utf8")
      .catch(() => "Especificação não encontrada em docs/importador-sites-especificacao.md."),
    fs
      .readFile(path.join(docsDir, "prompt-ia-geracao-sites-moinhocms.md"), "utf8")
      .catch(() => "Guia de prompt não encontrado em docs/prompt-ia-geracao-sites-moinhocms.md."),
  ]);

  // Extract Option A fenced block so one-click copy grabs clean prompt text
  const blockMatch = promptMarkdown.match(/```text\n([\s\S]*?)```/);
  const aiPromptBlock = blockMatch?.[1]?.trim() || promptMarkdown;

  return { specMarkdown, promptMarkdown, aiPromptBlock };
}

async function BackofficeImporterContent() {
  const gate = await requireBackofficePageAuth();
  if (gate.status === "forbidden") {
    return (
      <main className="mx-auto max-w-xl px-6 py-20 text-center">
        <div className="space-y-4 rounded-xl border border-red-200 bg-white p-8">
          <h1 className="font-display text-2xl font-bold uppercase text-red-700">
            Acesso Restrito
          </h1>
          <p className="text-sm text-[var(--platform-text-secondary,#475569)]">
            Somente administradores da plataforma podem importar sites por pacote .zip.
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
  const [tenants, docs] = await Promise.all([
    prisma.tenant.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    loadImporterDocs(),
  ]);

  return (
    <BackofficeShell
      userName={auth.name}
      userEmail={auth.email}
      title="Importador Controlado de Sites (.zip)"
      description="Importe sites estruturados (Cenário 1) ou converta pacotes HTML estáticos com revisão (Cenário 2), além da especificação pronta para IA."
    >
      <BackofficeSiteImporter
        existingTenants={tenants}
        specMarkdown={docs.specMarkdown}
        promptMarkdown={docs.promptMarkdown}
        aiPromptBlock={docs.aiPromptBlock}
      />
    </BackofficeShell>
  );
}

export default function BackofficeImporterPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-[var(--platform-text-secondary,#475569)]">
          Carregando...
        </div>
      }
    >
      <BackofficeImporterContent />
    </Suspense>
  );
}
