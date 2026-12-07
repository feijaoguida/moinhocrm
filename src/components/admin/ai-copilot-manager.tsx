"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ReadableAIOutput } from "@/components/admin/ai-assist-button";
import { adminFetch } from "@/lib/admin/paths";
import {
  AI_PROVIDERS,
  AI_TASK_LABELS,
  AI_TASK_TYPES,
  type AIProviderName,
  type AITaskType,
} from "@/modules/ai/metadata";

export interface AIConfigView {
  provider: string;
  model: string;
  monthlyTokenQuota: number;
  isEnabled: boolean;
  hasApiKey: boolean;
  monthlyTokensUsed: number;
}

export interface AIGenerationRow {
  id: string;
  taskType: string;
  provider: string;
  model: string;
  status: string;
  outputData: unknown;
  warnings: unknown;
  promptTokens: number;
  completionTokens: number;
}

export function AICopilotManager({
  initialConfig,
  initialGenerations,
  canManageConfig,
}: {
  initialConfig: AIConfigView;
  initialGenerations: AIGenerationRow[];
  canManageConfig: boolean;
}) {
  const router = useRouter();
  const [config, setConfig] = useState(initialConfig);
  const [generations, setGenerations] = useState(initialGenerations);

  const [provider, setProvider] = useState<AIProviderName>(
    (initialConfig.provider as AIProviderName) || "editorial_assist",
  );
  const [model, setModel] = useState(initialConfig.model);
  const [quota, setQuota] = useState(initialConfig.monthlyTokenQuota);
  const [isEnabled, setIsEnabled] = useState(initialConfig.isEnabled);
  const [apiKey, setApiKey] = useState("");

  const [taskType, setTaskType] = useState<AITaskType>("hero_copy");
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState("técnico, claro e consultivo");
  const [factsText, setFactsText] = useState("");
  const [originalText, setOriginalText] = useState("");

  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  async function reloadGenerations() {
    const res = await adminFetch("/api/admin/ai/generations");
    if (res.ok) {
      const body = (await res.json()) as { generations: AIGenerationRow[] };
      setGenerations(body.generations);
    }
    router.refresh();
  }

  async function handleSaveConfig(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setErrorMessage(null);

    const payload: Record<string, unknown> = {
      provider,
      model,
      monthlyTokenQuota: Number(quota),
      isEnabled,
    };
    if (apiKey.trim()) {
      payload.apiKey = apiKey.trim();
    }

    const res = await adminFetch("/api/admin/ai/config", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      setErrorMessage(body?.error?.message ?? "Erro ao salvar configuração de IA.");
      return;
    }

    const body = (await res.json()) as { config: AIConfigView };
    setConfig((prev) => ({ ...prev, ...body.config }));
    setApiKey("");
    setMessage("Configuração de IA atualizada.");
  }

  async function handleGenerate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setErrorMessage(null);
    setIsGenerating(true);

    try {
      const confirmedFacts = factsText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

      const res = await adminFetch("/api/admin/ai/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskType,
          topic,
          tone,
          confirmedFacts,
          originalText: originalText.trim() || undefined,
        }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setErrorMessage(body?.error?.message ?? "Erro ao gerar sugestão.");
        return;
      }

      setTopic("");
      setOriginalText("");
      setMessage("Rascunho gerado para revisão humana (nunca publicado automaticamente).");
      await reloadGenerations();
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleReview(id: string, decision: "ACCEPTED" | "DISCARDED") {
    const res = await adminFetch(`/api/admin/ai/generations/${id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision }),
    });
    if (res.ok) {
      await reloadGenerations();
    }
  }

  return (
    <div className="space-y-8">
      {errorMessage ? (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700"
        >
          {errorMessage}
        </p>
      ) : null}
      {message ? (
        <p
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800"
        >
          {message}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleGenerate}
          className="space-y-4 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-6"
        >
          <h2 className="font-display text-xl font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
            Gerar rascunho assistido
          </h2>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)]">
              Tipo de tarefa
            </label>
            <select
              value={taskType}
              onChange={(e) => setTaskType(e.target.value as AITaskType)}
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
            >
              {AI_TASK_TYPES.map((type) => (
                <option key={type} value={type}>
                  {AI_TASK_LABELS[type]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)]">
              Tema / Produto / Página
            </label>
            <input
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Ex.: Linha de moagem industrial"
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)]">
              Tom de voz
            </label>
            <input
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)]">
              Fatos confirmados (1 por linha — IA não inventará especificações ausentes)
            </label>
            <textarea
              rows={3}
              value={factsText}
              onChange={(e) => setFactsText(e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white p-2.5 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)]">
              Texto original (opcional)
            </label>
            <textarea
              rows={3}
              value={originalText}
              onChange={(e) => setOriginalText(e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white p-2.5 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={isGenerating}
            className="rounded-md bg-[var(--theme-action,#F58321)] px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--theme-on-action,#241F21)] transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {isGenerating ? "Gerando..." : "Gerar sugestão em rascunho"}
          </button>
        </form>

        <div className="space-y-4 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-6">
          <h2 className="font-display text-xl font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
            Provedor & Consumo Mensal
          </h2>
          <p className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] px-3 py-2 text-xs font-medium text-[var(--theme-text-secondary,#5C5C5C)]">
            Uso no mês: {config.monthlyTokensUsed} / {config.monthlyTokenQuota} tokens ·{" "}
            {config.hasApiKey ? "Chave criptografada configurada" : "Sem chave externa"}
          </p>

          {canManageConfig ? (
            <form onSubmit={handleSaveConfig} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)]">
                  Provedor
                </label>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value as AIProviderName)}
                  className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
                >
                  {AI_PROVIDERS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)]">
                    Modelo
                  </label>
                  <input
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)]">
                    Cota mensal (tokens)
                  </label>
                  <input
                    type="number"
                    min={1000}
                    value={quota}
                    onChange={(e) => setQuota(Number(e.target.value))}
                    className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)]">
                  Nova API Key (opcional; armazenada com AES-256-GCM e nunca reexibida)
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-..."
                  className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--theme-on-surface,#241F21)]">
                <input
                  type="checkbox"
                  checked={isEnabled}
                  onChange={(e) => setIsEnabled(e.target.checked)}
                />
                Assistente habilitado para este tenant
              </label>
              <button
                type="submit"
                className="rounded-md bg-[var(--theme-primary,#241F21)] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2E282A]"
              >
                Salvar configuração
              </button>
            </form>
          ) : null}
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
          Fila de Revisão Humana
        </h2>
        {generations.length === 0 ? (
          <p className="rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-6 text-sm text-[var(--theme-text-secondary,#5C5C5C)]">
            Nenhuma geração registrada ainda.
          </p>
        ) : (
          generations.map((gen) => {
            const warnings = Array.isArray(gen.warnings) ? (gen.warnings as string[]) : [];
            return (
              <div
                key={gen.id}
                className="space-y-3 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm text-[var(--theme-on-surface,#241F21)]">
                    <strong>
                      {gen.taskType in AI_TASK_LABELS
                        ? AI_TASK_LABELS[gen.taskType as AITaskType]
                        : gen.taskType}
                    </strong>{" "}
                    <span className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                      ({gen.provider}/{gen.model} · {gen.status} ·{" "}
                      {gen.promptTokens + gen.completionTokens} tokens)
                    </span>
                  </div>
                  {gen.status === "PENDING_REVIEW" ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleReview(gen.id, "ACCEPTED")}
                        className="rounded bg-[var(--theme-action,#F58321)] px-3 py-1 text-xs font-bold text-[var(--theme-on-action,#241F21)] hover:opacity-90"
                      >
                        Aceitar rascunho
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReview(gen.id, "DISCARDED")}
                        className="rounded border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-1 text-xs font-medium text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
                      >
                        Descartar
                      </button>
                    </div>
                  ) : null}
                </div>

                {warnings.length > 0 ? (
                  <ul className="list-disc space-y-1 rounded bg-amber-50 px-6 py-2 text-xs text-amber-900">
                    {warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                ) : null}

                <ReadableAIOutput data={gen.outputData} />

                <details className="text-[11px] text-[var(--theme-text-secondary,#5C5C5C)]">
                  <summary className="cursor-pointer font-semibold hover:text-[var(--theme-on-surface,#241F21)]">
                    Ver JSON técnico
                  </summary>
                  <pre className="mt-2 overflow-x-auto rounded border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-3 text-xs text-[var(--theme-on-surface,#241F21)]">
                    {JSON.stringify(gen.outputData, null, 2)}
                  </pre>
                </details>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
