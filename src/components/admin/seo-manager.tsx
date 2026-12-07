"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminFetch } from "@/lib/admin/paths";

export interface SeoSettingsData {
  brandName: string | null;
  tagline: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  address: string | null;
  allowSearchIndexing: boolean;
  allowOaiSearchBot: boolean;
  allowGptBot: boolean;
  googleSiteVerification: string | null;
  ga4MeasurementId: string | null;
  gtmContainerId: string | null;
}

export interface RedirectRow {
  id: string;
  fromPath: string;
  toPath: string;
  statusCode: number;
}

export function SeoManager({
  initialSettings,
  initialRedirects,
}: {
  initialSettings: SeoSettingsData;
  initialRedirects: RedirectRow[];
}) {
  const router = useRouter();
  const [brandName, setBrandName] = useState(initialSettings.brandName ?? "");
  const [contactEmail, setContactEmail] = useState(initialSettings.contactEmail ?? "");
  const [contactPhone, setContactPhone] = useState(initialSettings.contactPhone ?? "");
  const [address, setAddress] = useState(initialSettings.address ?? "");
  const [allowSearchIndexing, setAllowSearchIndexing] = useState(
    initialSettings.allowSearchIndexing,
  );
  const [allowOaiSearchBot, setAllowOaiSearchBot] = useState(initialSettings.allowOaiSearchBot);
  const [allowGptBot, setAllowGptBot] = useState(initialSettings.allowGptBot);
  const [googleSiteVerification, setGoogleSiteVerification] = useState(
    initialSettings.googleSiteVerification ?? "",
  );
  const [ga4MeasurementId, setGa4MeasurementId] = useState(initialSettings.ga4MeasurementId ?? "");
  const [gtmContainerId, setGtmContainerId] = useState(initialSettings.gtmContainerId ?? "");

  const [redirects, setRedirects] = useState<RedirectRow[]>(initialRedirects);
  const [fromPath, setFromPath] = useState("");
  const [toPath, setToPath] = useState("");
  const [statusCode, setStatusCode] = useState<301 | 308>(301);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSaveSettings(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setErrorMessage(null);

    const res = await adminFetch("/api/admin/seo/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brandName: brandName.trim() || null,
        contactEmail: contactEmail.trim() || null,
        contactPhone: contactPhone.trim() || null,
        address: address.trim() || null,
        allowSearchIndexing,
        allowOaiSearchBot,
        allowGptBot,
        googleSiteVerification: googleSiteVerification.trim() || null,
        ga4MeasurementId: ga4MeasurementId.trim() || null,
        gtmContainerId: gtmContainerId.trim() || null,
      }),
    });

    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      setErrorMessage(body?.error?.message ?? "Erro ao salvar configurações SEO.");
      return;
    }

    setMessage("Configurações SEO atualizadas.");
    router.refresh();
  }

  async function reloadRedirects() {
    const res = await adminFetch("/api/admin/seo/redirects");
    if (res.ok) {
      const body = (await res.json()) as { redirects: RedirectRow[] };
      setRedirects(body.redirects);
    }
    router.refresh();
  }

  async function handleAddRedirect(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setErrorMessage(null);

    const res = await adminFetch("/api/admin/seo/redirects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fromPath, toPath, statusCode }),
    });

    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      setErrorMessage(body?.error?.message ?? "Erro ao criar redirecionamento.");
      return;
    }

    setFromPath("");
    setToPath("");
    await reloadRedirects();
  }

  async function handleDeleteRedirect(id: string) {
    const res = await adminFetch(`/api/admin/seo/redirects/${id}`, { method: "DELETE" });
    if (res.ok) {
      await reloadRedirects();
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

      <form
        onSubmit={handleSaveSettings}
        className="space-y-5 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-6"
      >
        <h2 className="font-display text-xl font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
          Identidade, Indexação & Crawlers
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)]">
              Nome da marca
            </label>
            <input
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)]">
              E-mail de contato
            </label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)]">
              Telefone
            </label>
            <input
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)]">
              Endereço
            </label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-2.5 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--theme-on-surface,#241F21)]">
            Políticas de rastreamento (robots.txt)
          </p>
          <label className="flex cursor-pointer items-start gap-2 text-sm text-[var(--theme-on-surface,#241F21)]">
            <input
              type="checkbox"
              checked={allowSearchIndexing}
              onChange={(e) => setAllowSearchIndexing(e.target.checked)}
              className="mt-1"
            />
            <span>Permitir buscadores públicos (Google, Bing e sitemap.xml)</span>
          </label>
          <label className="flex cursor-pointer items-start gap-2 text-sm text-[var(--theme-on-surface,#241F21)]">
            <input
              type="checkbox"
              checked={allowOaiSearchBot}
              onChange={(e) => setAllowOaiSearchBot(e.target.checked)}
              className="mt-1"
            />
            <span>
              Permitir <code>OAI-SearchBot</code> (inclusão em resultados de busca do ChatGPT)
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-2 text-sm text-[var(--theme-on-surface,#241F21)]">
            <input
              type="checkbox"
              checked={allowGptBot}
              onChange={(e) => setAllowGptBot(e.target.checked)}
              className="mt-1"
            />
            <span>
              Permitir <code>GPTBot</code> (rastreamento para treinamento de modelos OpenAI)
            </span>
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)]">
              Google Site Verification
            </label>
            <input
              value={googleSiteVerification}
              onChange={(e) => setGoogleSiteVerification(e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)]">
              GA4 (G-...)
            </label>
            <input
              value={ga4MeasurementId}
              onChange={(e) => setGa4MeasurementId(e.target.value)}
              placeholder="G-XXXXXXXXXX"
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)]">
              GTM (GTM-...)
            </label>
            <input
              value={gtmContainerId}
              onChange={(e) => setGtmContainerId(e.target.value)}
              placeholder="GTM-XXXXXXX"
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          className="rounded-md bg-[var(--theme-action,#F58321)] px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--theme-on-action,#241F21)] hover:opacity-90"
        >
          Salvar configurações SEO
        </button>
      </form>

      <div className="space-y-4 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-6">
        <h2 className="font-display text-xl font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
          Redirecionamentos (301 / 308)
        </h2>
        <form onSubmit={handleAddRedirect} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto]">
          <input
            required
            value={fromPath}
            onChange={(e) => setFromPath(e.target.value)}
            placeholder="/origem-antiga"
            className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
          />
          <input
            required
            value={toPath}
            onChange={(e) => setToPath(e.target.value)}
            placeholder="/destino-atual"
            className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
          />
          <select
            value={statusCode}
            onChange={(e) => setStatusCode(Number(e.target.value) === 308 ? 308 : 301)}
            className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none"
          >
            <option value={301}>301</option>
            <option value={308}>308</option>
          </select>
          <button
            type="submit"
            className="rounded-md bg-[var(--theme-primary,#241F21)] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2E282A]"
          >
            Adicionar
          </button>
        </form>

        {redirects.length === 0 ? (
          <p className="text-sm text-[var(--theme-text-secondary,#5C5C5C)]">
            Nenhum redirecionamento cadastrado.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--theme-outline,#D4D6D9)] text-sm">
            {redirects.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between py-2.5 text-[var(--theme-on-surface,#241F21)]"
              >
                <span>
                  <code className="rounded bg-[var(--theme-surface-alt,#F2F3F4)] px-1.5 py-0.5 text-xs">
                    {r.fromPath}
                  </code>{" "}
                  →{" "}
                  <code className="rounded bg-[var(--theme-surface-alt,#F2F3F4)] px-1.5 py-0.5 text-xs">
                    {r.toPath}
                  </code>{" "}
                  ({r.statusCode})
                </span>
                <button
                  type="button"
                  onClick={() => handleDeleteRedirect(r.id)}
                  className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  Remover
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
