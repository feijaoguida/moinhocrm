"use client";

import { useState } from "react";
import { adminFetch } from "@/lib/admin/paths";
import type { AITaskType } from "@/modules/ai/metadata";

const FIELD_LABELS: Record<string, string> = {
  headline: "Título principal",
  subheadline: "Subtítulo",
  primaryCtaLabel: "Texto do CTA principal",
  seoTitle: "Título SEO (Meta Title)",
  seoDescription: "Meta Description",
  summary: "Resumo",
  descriptionHtml: "Descrição sugerida",
  title: "Título sugerido",
  excerpt: "Resumo / Excerpt",
  bodyHtml: "Corpo do artigo (HTML)",
  rewrittenText: "Texto reescrito",
  highlights: "Destaques",
  items: "Itens / FAQ",
};

export function ReadableAIOutput({
  data,
  onCopy,
}: {
  data: unknown;
  onCopy?: (value: string) => void;
}) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onCopy?.(text);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  if (!data || typeof data !== "object") {
    return (
      <p className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">{String(data ?? "")}</p>
    );
  }

  const entries = Object.entries(data as Record<string, unknown>);

  return (
    <div className="space-y-2.5">
      {entries.map(([key, value]) => {
        const label = FIELD_LABELS[key] ?? key;
        const formatted =
          typeof value === "string"
            ? value
            : Array.isArray(value)
              ? value
                  .map((item) =>
                    typeof item === "string" ? `• ${item}` : JSON.stringify(item, null, 2),
                  )
                  .join("\n")
              : JSON.stringify(value, null, 2);

        return (
          <div
            key={key}
            className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[#F9F9FA] p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wide text-[var(--theme-action,#A34C00)]">
                {label}
              </span>
              <button
                type="button"
                onClick={() => void copyText(key, formatted)}
                className="rounded border border-[var(--theme-outline,#D4D6D9)] bg-white px-2 py-0.5 text-[10px] font-semibold text-[var(--theme-on-surface,#241F21)] hover:border-[var(--theme-action,#F58321)]"
              >
                {copiedKey === key ? "Copiado ✓" : "Copiar"}
              </button>
            </div>
            <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-[var(--theme-on-surface,#241F21)]">
              {formatted}
            </p>
          </div>
        );
      })}
    </div>
  );
}

export function AiAssistButton({
  taskType,
  topic,
  originalText,
  confirmedFacts = [],
  label = "✨ Sugerir com IA",
  onApply,
}: {
  taskType: AITaskType;
  topic: string;
  originalText?: string;
  confirmedFacts?: string[];
  label?: string;
  onApply: (outputData: Record<string, unknown>) => void;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    id: string;
    outputData: Record<string, unknown>;
    warnings: string[];
  } | null>(null);

  async function handleGenerate() {
    setOpen(true);
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await adminFetch("/api/admin/ai/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskType,
          topic: topic.trim() || "Conteúdo institucional",
          tone: "técnico, claro e consultivo",
          confirmedFacts: confirmedFacts.filter(Boolean),
          originalText: originalText?.trim() || undefined,
        }),
      });

      const body = (await res.json().catch(() => null)) as {
        generation?: { id: string; outputData: unknown; warnings?: unknown };
        error?: { message?: string };
      } | null;

      if (!res.ok || !body?.generation) {
        setError(body?.error?.message ?? "Não foi possível gerar sugestão com IA.");
        return;
      }

      const output =
        body.generation.outputData && typeof body.generation.outputData === "object"
          ? (body.generation.outputData as Record<string, unknown>)
          : {};
      const warnings = Array.isArray(body.generation.warnings)
        ? (body.generation.warnings as string[])
        : [];

      setResult({ id: body.generation.id, outputData: output, warnings });
    } catch {
      setError("Erro de rede ao consultar o assistente de IA.");
    } finally {
      setLoading(false);
    }
  }

  async function handleApply() {
    if (!result) return;
    await adminFetch(`/api/admin/ai/generations/${result.id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision: "ACCEPTED" }),
    }).catch(() => undefined);
    onApply(result.outputData);
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleGenerate()}
        className="inline-flex items-center gap-1 rounded-md border border-[var(--theme-action,#F58321)] bg-[var(--theme-action,#F58321)]/10 px-2.5 py-1 text-[11px] font-bold text-[var(--theme-action,#A34C00)] transition-colors hover:bg-[var(--theme-action,#F58321)]/20"
      >
        {label}
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Sugestão assistida por IA"
        >
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-primary,#241F21)] px-5 py-3.5 text-white">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--theme-action,#F58321)]">
                  Revisão Humana Obrigatória
                </p>
                <h3 className="font-display text-lg font-bold uppercase">
                  Sugestão do Copiloto IA
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded border border-[#3E3739] px-2.5 py-1 text-xs font-semibold text-white"
              >
                Fechar ✕
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {loading ? (
                <p className="text-sm text-[var(--theme-text-secondary,#5C5C5C)]">
                  Gerando rascunho contextual...
                </p>
              ) : error ? (
                <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </p>
              ) : result ? (
                <>
                  {result.warnings.length > 0 ? (
                    <ul className="list-disc space-y-1 rounded bg-amber-50 px-6 py-2.5 text-xs text-amber-900">
                      {result.warnings.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  ) : null}
                  <ReadableAIOutput data={result.outputData} />
                </>
              ) : null}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-4 py-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
              >
                Descartar
              </button>
              {result ? (
                <button
                  type="button"
                  onClick={() => void handleApply()}
                  className="rounded-md bg-[var(--theme-action,#F58321)] px-4 py-2 text-xs font-bold uppercase text-[var(--theme-on-action,#241F21)] hover:opacity-90"
                >
                  Aplicar no rascunho
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
