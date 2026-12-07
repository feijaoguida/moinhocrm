"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { HtmlCompatibilityReport } from "@/modules/importer/html-converter";
import { SITE_PACKAGE_TEMPLATE } from "@/modules/importer/manifest";
import type { StructuredImportPreviewResult } from "@/modules/importer/structured-importer";

interface ExistingTenantOption {
  id: string;
  name: string;
  slug: string;
}

interface ImportExecuteResult {
  tenant: { id: string; name: string; slug: string };
  createdAdmin: { email: string; name: string; isNewUser: boolean } | null;
  generatedPassword: string | null;
  accessUrls: {
    pathUrl: string;
    subdomainUrl: string | null;
    primaryCustomDomainUrl: string | null;
  };
  stats: {
    pagesCount: number;
    categoriesCount: number;
    productsCount: number;
    articlesCount: number;
    projectCasesCount: number;
    redirectsCount: number;
    uploadedAssetsCount: number;
  };
  warnings: string[];
}

export function BackofficeSiteImporter({
  existingTenants,
  specMarkdown,
  promptMarkdown,
  aiPromptBlock,
}: {
  existingTenants: ExistingTenantOption[];
  specMarkdown: string;
  promptMarkdown: string;
  aiPromptBlock: string;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"structured" | "html" | "docs">("structured");

  // Scenario 1 state
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [mode, setMode] = useState<"create" | "update">("create");
  const [targetSlug, setTargetSlug] = useState(existingTenants[0]?.slug ?? "");
  const [preview, setPreview] = useState<StructuredImportPreviewResult | null>(null);
  const [executeResult, setExecuteResult] = useState<ImportExecuteResult | null>(null);

  // Scenario 2 state
  const [htmlZipFile, setHtmlZipFile] = useState<File | null>(null);
  const [htmlTenantName, setHtmlTenantName] = useState("");
  const [htmlTenantSlug, setHtmlTenantSlug] = useState("");
  const [htmlReport, setHtmlReport] = useState<HtmlCompatibilityReport | null>(null);
  const [draftJsonText, setDraftJsonText] = useState("");
  const [htmlPreview, setHtmlPreview] = useState<StructuredImportPreviewResult | null>(null);

  const [busy, setBusy] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function runPreview(
    file: File,
    options: { mode: "create" | "update"; targetTenantSlug?: string; manifestOverride?: string },
    target: "structured" | "html",
  ) {
    setBusy(true);
    setErrorMessage(null);
    setExecuteResult(null);
    try {
      const formData = new FormData();
      formData.set("file", file);
      formData.set("mode", options.mode);
      if (options.mode === "update" && options.targetTenantSlug) {
        formData.set("targetTenantSlug", options.targetTenantSlug);
      }
      if (options.manifestOverride) {
        formData.set("manifestOverride", options.manifestOverride);
      }

      const res = await fetch("/api/backoffice/importer/preview", {
        method: "POST",
        body: formData,
      });
      const body = (await res.json().catch(() => null)) as {
        preview?: StructuredImportPreviewResult;
        error?: { message?: string };
      } | null;

      if (!res.ok || !body?.preview) {
        setErrorMessage(body?.error?.message ?? "Falha ao validar pacote .zip.");
        return;
      }

      if (target === "structured") {
        setPreview(body.preview);
      } else {
        setHtmlPreview(body.preview);
      }
    } finally {
      setBusy(false);
    }
  }

  async function runExecute(
    file: File,
    options: { mode: "create" | "update"; targetTenantSlug?: string; manifestOverride?: string },
  ) {
    setBusy(true);
    setErrorMessage(null);
    try {
      const formData = new FormData();
      formData.set("file", file);
      formData.set("mode", options.mode);
      formData.set("dryRunConfirmed", "true");
      if (options.mode === "update" && options.targetTenantSlug) {
        formData.set("targetTenantSlug", options.targetTenantSlug);
      }
      if (options.manifestOverride) {
        formData.set("manifestOverride", options.manifestOverride);
      }

      const res = await fetch("/api/backoffice/importer/execute", {
        method: "POST",
        body: formData,
      });
      const body = (await res.json().catch(() => null)) as {
        result?: ImportExecuteResult;
        error?: { message?: string };
      } | null;

      if (!res.ok || !body?.result) {
        setErrorMessage(body?.error?.message ?? "Falha ao executar importação.");
        return;
      }

      setExecuteResult(body.result);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleConvertHtml() {
    if (!htmlZipFile) return;
    setBusy(true);
    setErrorMessage(null);
    setHtmlPreview(null);
    setExecuteResult(null);
    try {
      const formData = new FormData();
      formData.set("file", htmlZipFile);
      if (htmlTenantName.trim()) formData.set("tenantName", htmlTenantName.trim());
      if (htmlTenantSlug.trim()) formData.set("tenantSlug", htmlTenantSlug.trim());

      const res = await fetch("/api/backoffice/importer/convert-html", {
        method: "POST",
        body: formData,
      });
      const body = (await res.json().catch(() => null)) as {
        draftManifest?: unknown;
        report?: HtmlCompatibilityReport;
        error?: { message?: string };
      } | null;

      if (!res.ok || !body?.draftManifest || !body.report) {
        setErrorMessage(body?.error?.message ?? "Não foi possível analisar o pacote HTML.");
        return;
      }

      setHtmlReport(body.report);
      setDraftJsonText(JSON.stringify(body.draftManifest, null, 2));
    } finally {
      setBusy(false);
    }
  }

  function handleDownloadTemplate() {
    const blob = new Blob([JSON.stringify(SITE_PACKAGE_TEMPLATE, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "site-template.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleCopyAiPrompt() {
    try {
      await navigator.clipboard.writeText(aiPromptBlock);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 3000);
    } catch {
      setErrorMessage("Não foi possível copiar para a área de transferência automaticamente.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-[var(--platform-outline,#DCE3F1)] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("structured")}
          className={`rounded-md px-4 py-2 text-xs font-bold uppercase tracking-wide ${
            activeTab === "structured"
              ? "bg-[var(--platform-primary,#11182E)] text-white"
              : "border border-[var(--platform-outline,#DCE3F1)] bg-white text-[var(--platform-on-surface,#11182E)] hover:bg-[var(--platform-surface-alt,#F5F7FB)]"
          }`}
        >
          Cenário 1: ZIP Estruturado (site.json)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("html")}
          className={`rounded-md px-4 py-2 text-xs font-bold uppercase tracking-wide ${
            activeTab === "html"
              ? "bg-[var(--platform-primary,#11182E)] text-white"
              : "border border-[var(--platform-outline,#DCE3F1)] bg-white text-[var(--platform-on-surface,#11182E)] hover:bg-[var(--platform-surface-alt,#F5F7FB)]"
          }`}
        >
          Cenário 2: Converter ZIP HTML Estático
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("docs")}
          className={`rounded-md px-4 py-2 text-xs font-bold uppercase tracking-wide ${
            activeTab === "docs"
              ? "bg-[var(--platform-action,#2563EB)] text-[var(--platform-on-action,#FFFFFF)]"
              : "border border-[var(--platform-outline,#DCE3F1)] bg-white text-[var(--platform-on-surface,#11182E)] hover:bg-[var(--platform-surface-alt,#F5F7FB)]"
          }`}
        >
          Guia do ZIP &amp; Prompt para IA
        </button>
      </div>

      {errorMessage ? (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700"
        >
          {errorMessage}
        </p>
      ) : null}

      {executeResult ? (
        <section className="space-y-3 rounded-lg border border-emerald-300 bg-emerald-50 p-5 text-sm text-emerald-950">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold uppercase">
              Importação concluída: {executeResult.tenant.name} (/{executeResult.tenant.slug})
            </h2>
            <div className="flex flex-wrap gap-2">
              <Link
                href={executeResult.accessUrls.pathUrl}
                target="_blank"
                className="rounded bg-[var(--platform-primary,#11182E)] px-3 py-1.5 text-xs font-bold uppercase text-white"
              >
                Abrir Site Publicado ↗
              </Link>
              <Link
                href={`/backoffice/tenants/${executeResult.tenant.id}`}
                className="rounded border border-emerald-700 px-3 py-1.5 text-xs font-bold uppercase"
              >
                Gerenciar Tenant →
              </Link>
            </div>
          </div>
          <p className="text-xs">
            <strong>Importado:</strong> {executeResult.stats.pagesCount} páginas ·{" "}
            {executeResult.stats.categoriesCount} categorias · {executeResult.stats.productsCount}{" "}
            produtos · {executeResult.stats.uploadedAssetsCount} mídias em MediaAsset
          </p>
          {executeResult.createdAdmin ? (
            <p className="text-xs">
              <strong>Admin inicial:</strong> {executeResult.createdAdmin.email}
              {executeResult.generatedPassword
                ? ` · Senha temporária: ${executeResult.generatedPassword}`
                : ""}
            </p>
          ) : null}
        </section>
      ) : null}

      {activeTab === "structured" ? (
        <div className="space-y-6">
          <section className="space-y-4 rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-6">
            <h2 className="font-display text-lg font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
              Importação Controlada — Pacote Estruturado (`site.json` + `assets/`)
            </h2>
            <p className="text-xs text-[var(--platform-text-secondary,#475569)]">
              Selecione um arquivo `.zip` gerado no padrão RKSpace. A validação em Dry-Run é
              obrigatória antes da gravação no banco.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
                  Arquivo `.zip` *
                </label>
                <input
                  type="file"
                  accept=".zip"
                  onChange={(e) => {
                    setZipFile(e.target.files?.[0] ?? null);
                    setPreview(null);
                  }}
                  className="mt-1 block w-full text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
                  Modo de Destino
                </label>
                <select
                  value={mode}
                  onChange={(e) => {
                    setMode(e.target.value as "create" | "update");
                    setPreview(null);
                  }}
                  className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-white px-3 py-2 text-sm"
                >
                  <option value="create">Criar novo tenant a partir do site.json</option>
                  <option value="update">Atualizar tenant existente</option>
                </select>
              </div>

              {mode === "update" ? (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
                    Tenant de Destino
                  </label>
                  <select
                    value={targetSlug}
                    onChange={(e) => {
                      setTargetSlug(e.target.value);
                      setPreview(null);
                    }}
                    className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-white px-3 py-2 text-sm"
                  >
                    {existingTenants.map((t) => (
                      <option key={t.id} value={t.slug}>
                        {t.name} (/{t.slug})
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                disabled={!zipFile || busy}
                onClick={() =>
                  zipFile &&
                  void runPreview(zipFile, { mode, targetTenantSlug: targetSlug }, "structured")
                }
                className="rounded-md bg-[var(--platform-primary,#11182E)] px-5 py-2.5 text-xs font-bold uppercase text-white hover:opacity-90 disabled:opacity-50"
              >
                {busy ? "Validando..." : "1. Pré-visualizar (Dry-Run)"}
              </button>

              {preview?.valid ? (
                <button
                  type="button"
                  disabled={!zipFile || busy}
                  onClick={() =>
                    zipFile && void runExecute(zipFile, { mode, targetTenantSlug: targetSlug })
                  }
                  className="rounded-md bg-[var(--platform-action,#2563EB)] px-5 py-2.5 text-xs font-bold uppercase text-[var(--platform-on-action,#FFFFFF)] hover:opacity-90 disabled:opacity-50"
                >
                  {busy ? "Importando..." : "2. Confirmar e Executar Importação"}
                </button>
              ) : null}
            </div>
          </section>

          {preview ? <PreviewSummaryCard preview={preview} /> : null}
        </div>
      ) : null}

      {activeTab === "html" ? (
        <div className="space-y-6">
          <section className="space-y-4 rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-6">
            <h2 className="font-display text-lg font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
              Conversor Assistido — Site HTML/Tailwind/JS Estático
            </h2>
            <p className="text-xs text-[var(--platform-text-secondary,#475569)]">
              Extrai textos, paleta hex, links e imagens sem executar JavaScript do pacote. Revise o
              JSON resultante antes de validar e importar.
            </p>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
                  Arquivo `.zip` HTML *
                </label>
                <input
                  type="file"
                  accept=".zip"
                  onChange={(e) => {
                    setHtmlZipFile(e.target.files?.[0] ?? null);
                    setHtmlReport(null);
                    setHtmlPreview(null);
                  }}
                  className="mt-1 block w-full text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
                  Nome do Tenant (opcional)
                </label>
                <input
                  value={htmlTenantName}
                  onChange={(e) => setHtmlTenantName(e.target.value)}
                  placeholder="Sobrescrever nome"
                  className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
                  Slug do Tenant (opcional)
                </label>
                <input
                  value={htmlTenantSlug}
                  onChange={(e) => setHtmlTenantSlug(e.target.value)}
                  placeholder="ex: cliente-novo"
                  className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={!htmlZipFile || busy}
              onClick={() => void handleConvertHtml()}
              className="rounded-md bg-[var(--platform-primary,#11182E)] px-5 py-2.5 text-xs font-bold uppercase text-white disabled:opacity-50"
            >
              {busy ? "Analisando..." : "1. Analisar e Gerar Draft `site.json`"}
            </button>
          </section>

          {htmlReport ? (
            <section className="space-y-4 rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
                  Relatório de Compatibilidade (Score: {htmlReport.score}/100)
                </h3>
                <span className="text-xs text-[var(--platform-text-secondary,#475569)]">
                  {htmlReport.detectedPages.length} HTML · {htmlReport.detectedAssets.length} mídias
                  · {htmlReport.detectedProductsCount} produtos detectados
                </span>
              </div>

              {htmlReport.warnings.length > 0 ? (
                <ul className="space-y-1 rounded border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  {htmlReport.warnings.map((w, i) => (
                    <li key={i}>• {w}</li>
                  ))}
                </ul>
              ) : null}

              <div>
                <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
                  Manifesto `site.json` (revisão humana obrigatória antes do Dry-Run)
                </label>
                <textarea
                  rows={16}
                  value={draftJsonText}
                  onChange={(e) => {
                    setDraftJsonText(e.target.value);
                    setHtmlPreview(null);
                  }}
                  className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-[var(--platform-surface-alt,#F5F7FB)] p-3 font-mono text-xs"
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={!htmlZipFile || busy}
                  onClick={() =>
                    htmlZipFile &&
                    void runPreview(
                      htmlZipFile,
                      { mode: "create", manifestOverride: draftJsonText },
                      "html",
                    )
                  }
                  className="rounded-md bg-[var(--platform-primary,#11182E)] px-5 py-2.5 text-xs font-bold uppercase text-white disabled:opacity-50"
                >
                  2. Validar Dry-Run com este JSON
                </button>
                {htmlPreview?.valid ? (
                  <button
                    type="button"
                    disabled={!htmlZipFile || busy}
                    onClick={() =>
                      htmlZipFile &&
                      void runExecute(htmlZipFile, {
                        mode: "create",
                        manifestOverride: draftJsonText,
                      })
                    }
                    className="rounded-md bg-[var(--platform-action,#2563EB)] px-5 py-2.5 text-xs font-bold uppercase text-[var(--platform-on-action,#FFFFFF)] disabled:opacity-50"
                  >
                    3. Executar Importação
                  </button>
                ) : null}
              </div>
            </section>
          ) : null}

          {htmlPreview ? <PreviewSummaryCard preview={htmlPreview} /> : null}
        </div>
      ) : null}

      {activeTab === "docs" ? (
        <div className="space-y-6">
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-5">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
                Ferramentas Rápidas para Gerar Pacotes Compatíveis com IA
              </h2>
              <p className="text-xs text-[var(--platform-text-secondary,#475569)]">
                Copie o bloco de instruções para o final do prompt da sua IA ou baixe o template
                v1.0 de referência.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleCopyAiPrompt()}
                className="rounded-md bg-[var(--platform-action,#2563EB)] px-4 py-2 text-xs font-bold uppercase text-[var(--platform-on-action,#FFFFFF)] hover:opacity-90"
              >
                {copiedPrompt ? "✓ Prompt Copiado!" : "Copiar Prompt Completo para IA"}
              </button>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="rounded-md border border-[var(--platform-primary,#11182E)] px-4 py-2 text-xs font-bold uppercase text-[var(--platform-on-surface,#11182E)] hover:bg-[var(--platform-surface-alt,#F5F7FB)]"
              >
                Baixar `site-template.json`
              </button>
            </div>
          </section>

          <section className="space-y-3 rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-6">
            <h3 className="font-display text-base font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
              Guia de Prompt para IA (`docs/prompt-ia-geracao-sites-moinhocms.md`)
            </h3>
            <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-[var(--platform-surface-alt,#F5F7FB)] p-4 font-mono text-xs text-[var(--platform-on-surface,#11182E)]">
              {promptMarkdown}
            </pre>
          </section>

          <section className="space-y-3 rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-6">
            <h3 className="font-display text-base font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
              Especificação Técnica Completa (`docs/importador-sites-especificacao.md`)
            </h3>
            <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-[var(--platform-surface-alt,#F5F7FB)] p-4 font-mono text-xs text-[var(--platform-on-surface,#11182E)]">
              {specMarkdown}
            </pre>
          </section>
        </div>
      ) : null}
    </div>
  );
}

function PreviewSummaryCard({ preview }: { preview: StructuredImportPreviewResult }) {
  return (
    <section
      className={`space-y-3 rounded-lg border p-5 ${
        preview.valid ? "border-emerald-300 bg-emerald-50/70" : "border-red-300 bg-red-50/70"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-base font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
          Resultado do Dry-Run:{" "}
          <span className={preview.valid ? "text-emerald-800" : "text-red-700"}>
            {preview.valid ? "APROVADO PARA IMPORTAÇÃO" : "REJEITADO COM ERROS"}
          </span>
        </h3>
        <span className="font-mono text-xs text-[var(--platform-text-secondary,#475569)]">
          /{preview.summary.tenantSlug || "-"} · tema: {preview.summary.themeKey}
        </span>
      </div>

      <div className="grid gap-2 text-xs sm:grid-cols-4">
        <div className="rounded bg-white p-2.5 border border-[var(--platform-outline,#DCE3F1)]">
          Páginas: <strong>{preview.summary.pagesCount}</strong> ({preview.summary.sectionsCount}{" "}
          blocos)
        </div>
        <div className="rounded bg-white p-2.5 border border-[var(--platform-outline,#DCE3F1)]">
          Catálogo: <strong>{preview.summary.categoriesCount}</strong> categ. /{" "}
          <strong>{preview.summary.productsCount}</strong> prod.
        </div>
        <div className="rounded bg-white p-2.5 border border-[var(--platform-outline,#DCE3F1)]">
          Assets no ZIP: <strong>{preview.summary.assetsInZipCount}</strong> (ref:{" "}
          {preview.summary.referencedAssetsCount})
        </div>
        <div className="rounded bg-white p-2.5 border border-[var(--platform-outline,#DCE3F1)]">
          Extras: <strong>{preview.summary.articlesCount}</strong> artigos /{" "}
          <strong>{preview.summary.projectCasesCount}</strong> cases
        </div>
      </div>

      {preview.errors.length > 0 ? (
        <ul className="space-y-1 rounded border border-red-200 bg-white p-3 text-xs text-red-700">
          {preview.errors.map((err, i) => (
            <li key={i}>✕ {err}</li>
          ))}
        </ul>
      ) : null}

      {preview.warnings.length > 0 ? (
        <ul className="space-y-1 rounded border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          {preview.warnings.map((w, i) => (
            <li key={i}>⚠ {w}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
