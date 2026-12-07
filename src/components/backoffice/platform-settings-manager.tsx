"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ThemeTokensEditor } from "@/components/shared/theme-tokens-editor";
import { THEME_DEFINITIONS, THEME_KEYS, type ThemeKey } from "@/modules/themes/registry";
import type { ThemeTokensInput } from "@/modules/themes/tokens";

export interface PlatformSettingsFormInitial {
  brandName: string;
  tagline: string;
  themeKey: ThemeKey;
  themeTokens: ThemeTokensInput;
  logoUrl: string;
  darkLogoUrl: string;
  faviconUrl: string;
  errorLogRetentionDays: number;
  errorLogAutoRecycleEnabled: boolean;
  errorLogMaxRows: number;
}

export function PlatformSettingsManager({
  initialValues,
}: {
  initialValues: PlatformSettingsFormInitial;
}) {
  const router = useRouter();
  const [values, setValues] = useState<PlatformSettingsFormInitial>(initialValues);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/backoffice/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandName: values.brandName.trim(),
          tagline: values.tagline.trim() || null,
          themeKey: values.themeKey,
          themeTokens: Object.keys(values.themeTokens).length > 0 ? values.themeTokens : null,
          logoUrl: values.logoUrl.trim() || null,
          darkLogoUrl: values.darkLogoUrl.trim() || null,
          faviconUrl: values.faviconUrl.trim() || null,
          errorLogRetentionDays: Number(values.errorLogRetentionDays) || 30,
          errorLogAutoRecycleEnabled: values.errorLogAutoRecycleEnabled,
          errorLogMaxRows: Number(values.errorLogMaxRows) || 5000,
        }),
      });

      const body = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;

      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Erro ao salvar configurações da plataforma.");
        return;
      }

      setMessage("Tema e configurações globais da plataforma salvos com sucesso!");
      router.refresh();
    } catch {
      setErrorMessage("Falha de comunicação ao salvar configurações.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {message ? (
        <p
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800"
        >
          {message}
        </p>
      ) : null}
      {errorMessage ? (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700"
        >
          {errorMessage}
        </p>
      ) : null}

      <section className="rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-6">
        <h2 className="font-display text-lg font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
          Identidade Global da Plataforma (Backoffice + Landing SaaS)
        </h2>
        <p className="mt-1 text-xs text-[var(--platform-text-secondary,#475569)]">
          Estas configurações controlam a aparência do portal `/backoffice` e da Landing Page
          comercial na raiz `/`.
        </p>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Nome da Plataforma *
            </label>
            <input
              required
              value={values.brandName}
              onChange={(e) => setValues({ ...values, brandName: e.target.value })}
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm text-[var(--platform-on-surface,#11182E)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Tagline / Descrição Curta
            </label>
            <input
              value={values.tagline}
              onChange={(e) => setValues({ ...values, tagline: e.target.value })}
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm text-[var(--platform-on-surface,#11182E)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              URL do Logo (Fundo Claro)
            </label>
            <input
              value={values.logoUrl}
              onChange={(e) => setValues({ ...values, logoUrl: e.target.value })}
              placeholder="/images/..."
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm text-[var(--platform-on-surface,#11182E)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              URL do Logo (Fundo Escuro)
            </label>
            <input
              value={values.darkLogoUrl}
              onChange={(e) => setValues({ ...values, darkLogoUrl: e.target.value })}
              placeholder="/images/..."
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm text-[var(--platform-on-surface,#11182E)]"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Tema Base da Plataforma
            </label>
            <select
              value={values.themeKey}
              onChange={(e) => setValues({ ...values, themeKey: e.target.value as ThemeKey })}
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-white px-3 py-2 text-sm text-[var(--platform-on-surface,#11182E)]"
            >
              {THEME_KEYS.map((key) => (
                <option key={key} value={key}>
                  {THEME_DEFINITIONS[key].label}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <ThemeTokensEditor
              themeKey={values.themeKey}
              tokens={values.themeTokens}
              onChange={(next) => setValues({ ...values, themeTokens: next })}
            />
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-6">
        <h2 className="font-display text-lg font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
          Política de Reciclagem de Logs de Erros
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Retenção (dias)
            </label>
            <input
              type="number"
              min={1}
              max={365}
              value={values.errorLogRetentionDays}
              onChange={(e) =>
                setValues({
                  ...values,
                  errorLogRetentionDays: Number(e.target.value) || 30,
                })
              }
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm text-[var(--platform-on-surface,#11182E)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Máximo de Registros Mantidos
            </label>
            <input
              type="number"
              min={100}
              max={100000}
              value={values.errorLogMaxRows}
              onChange={(e) =>
                setValues({
                  ...values,
                  errorLogMaxRows: Number(e.target.value) || 5000,
                })
              }
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm text-[var(--platform-on-surface,#11182E)]"
            />
          </div>
          <div className="flex items-end pb-2">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[var(--platform-on-surface,#11182E)]">
              <input
                type="checkbox"
                checked={values.errorLogAutoRecycleEnabled}
                onChange={(e) =>
                  setValues({ ...values, errorLogAutoRecycleEnabled: e.target.checked })
                }
                className="h-4 w-4 rounded border-[var(--platform-outline,#DCE3F1)]"
              />
              <span>Reciclagem automática via cron ativa</span>
            </label>
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-[var(--platform-action,#2563EB)] px-6 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--platform-on-action,#FFFFFF)] hover:opacity-90 disabled:opacity-60"
        >
          {saving ? "Salvando..." : "Salvar configurações da plataforma"}
        </button>
      </div>
    </form>
  );
}
