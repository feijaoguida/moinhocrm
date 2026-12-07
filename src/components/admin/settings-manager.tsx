"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { MediaPickerModal } from "@/components/admin/media-picker";
import { ThemeTokensEditor } from "@/components/shared/theme-tokens-editor";
import { adminFetch, extractAdminBasePathFromPathname, withTenantApiPath } from "@/lib/admin/paths";
import { THEME_DEFINITIONS, THEME_KEYS, type ThemeKey } from "@/modules/themes/registry";
import type { ThemeTokensInput } from "@/modules/themes/tokens";

export interface SiteSettingsFormValues {
  brandName: string;
  tagline: string;
  themeKey: ThemeKey;
  themeTokens: ThemeTokensInput;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  address: string;
  logoMediaId: string;
  leadNotificationEmail: string;
  instagramUrl: string;
  linkedinUrl: string;
  youtubeUrl: string;
  facebookUrl: string;
}

export function SettingsManager({ initialValues }: { initialValues: SiteSettingsFormValues }) {
  const router = useRouter();
  const basePath = extractAdminBasePathFromPathname(usePathname());
  const [values, setValues] = useState<SiteSettingsFormValues>(initialValues);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setErrorMessage(null);
    setIsSaving(true);

    try {
      const socialLinks: Record<string, string> = {};
      if (values.instagramUrl.trim()) socialLinks.instagram = values.instagramUrl.trim();
      if (values.linkedinUrl.trim()) socialLinks.linkedin = values.linkedinUrl.trim();
      if (values.youtubeUrl.trim()) socialLinks.youtube = values.youtubeUrl.trim();
      if (values.facebookUrl.trim()) socialLinks.facebook = values.facebookUrl.trim();

      const res = await adminFetch("/api/admin/seo/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandName: values.brandName.trim() || null,
          tagline: values.tagline.trim() || null,
          themeKey: values.themeKey,
          themeTokens: Object.keys(values.themeTokens).length > 0 ? values.themeTokens : null,
          contactEmail: values.contactEmail.trim() || null,
          contactPhone: values.contactPhone.trim() || null,
          whatsappNumber: values.whatsappNumber.trim() || null,
          address: values.address.trim() || null,
          logoMediaId: values.logoMediaId.trim() || null,
          leadNotificationEmail: values.leadNotificationEmail.trim() || null,
          socialLinks,
        }),
      });

      const body = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;

      if (!res.ok) {
        setErrorMessage(body?.error?.message ?? "Erro ao salvar configurações.");
        return;
      }

      setMessage("Configurações institucionais salvas com sucesso!");
      router.refresh();
    } finally {
      setIsSaving(false);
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

      <section className="rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-6 shadow-2xs">
        <h2 className="font-display text-lg font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
          Identidade da Marca
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              Nome da Marca
            </label>
            <input
              value={values.brandName}
              onChange={(e) => setValues({ ...values, brandName: e.target.value })}
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              Tagline / Slogan
            </label>
            <input
              value={values.tagline}
              onChange={(e) => setValues({ ...values, tagline: e.target.value })}
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              Tema Visual do Site Público
            </label>
            <select
              value={values.themeKey}
              onChange={(e) => setValues({ ...values, themeKey: e.target.value as ThemeKey })}
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
            >
              {THEME_KEYS.map((key) => (
                <option key={key} value={key}>
                  {THEME_DEFINITIONS[key].label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
              {THEME_DEFINITIONS[values.themeKey]?.description}
            </p>
          </div>
          <div className="md:col-span-2">
            <ThemeTokensEditor
              themeKey={values.themeKey}
              tokens={values.themeTokens}
              onChange={(next) => setValues({ ...values, themeTokens: next })}
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
            Logotipo do Site
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <div className="flex h-16 w-40 items-center justify-center rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-2">
              {values.logoMediaId ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={withTenantApiPath(basePath, `/api/media/${values.logoMediaId}`)}
                  alt={values.brandName || "Logo"}
                  className="max-h-12 max-w-full object-contain"
                />
              ) : (
                <span className="text-xs font-medium text-[var(--theme-text-secondary,#5C5C5C)]">
                  Sem logotipo
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="rounded-md border border-[var(--theme-primary,#241F21)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
              >
                Escolher logotipo
              </button>
              {values.logoMediaId ? (
                <button
                  type="button"
                  onClick={() => setValues({ ...values, logoMediaId: "" })}
                  className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  Usar padrão
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-6 shadow-2xs">
        <h2 className="font-display text-lg font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
          Contatos, WhatsApp & Notificações de Leads
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              E-mail de Contato Público
            </label>
            <input
              type="email"
              value={values.contactEmail}
              onChange={(e) => setValues({ ...values, contactEmail: e.target.value })}
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              Telefone Comercial
            </label>
            <input
              value={values.contactPhone}
              onChange={(e) => setValues({ ...values, contactPhone: e.target.value })}
              placeholder="(49) 3433-0000"
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              WhatsApp Comercial (apenas dígitos, com DDI 55)
            </label>
            <input
              value={values.whatsappNumber}
              onChange={(e) => setValues({ ...values, whatsappNumber: e.target.value })}
              placeholder="5549999999999"
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 font-mono text-sm text-[var(--theme-on-surface,#241F21)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              E-mail para Notificação de Novos Leads (SMTP)
            </label>
            <input
              type="email"
              value={values.leadNotificationEmail}
              onChange={(e) => setValues({ ...values, leadNotificationEmail: e.target.value })}
              placeholder="comercial@empresa.com.br"
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              Endereço Completo
            </label>
            <input
              value={values.address}
              onChange={(e) => setValues({ ...values, address: e.target.value })}
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
            />
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-6 shadow-2xs">
        <h2 className="font-display text-lg font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
          Redes Sociais
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              Instagram
            </label>
            <input
              type="url"
              value={values.instagramUrl}
              onChange={(e) => setValues({ ...values, instagramUrl: e.target.value })}
              placeholder="https://instagram.com/..."
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              LinkedIn
            </label>
            <input
              type="url"
              value={values.linkedinUrl}
              onChange={(e) => setValues({ ...values, linkedinUrl: e.target.value })}
              placeholder="https://linkedin.com/company/..."
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              YouTube
            </label>
            <input
              type="url"
              value={values.youtubeUrl}
              onChange={(e) => setValues({ ...values, youtubeUrl: e.target.value })}
              placeholder="https://youtube.com/@..."
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              Facebook
            </label>
            <input
              type="url"
              value={values.facebookUrl}
              onChange={(e) => setValues({ ...values, facebookUrl: e.target.value })}
              placeholder="https://facebook.com/..."
              className="mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)]"
            />
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSaving}
          className="rounded-md bg-[var(--theme-action,#F58321)] px-6 py-2.5 text-xs font-bold uppercase tracking-wide text-[var(--theme-on-action,#241F21)] hover:opacity-90 disabled:opacity-60"
        >
          {isSaving ? "Salvando..." : "Salvar configurações"}
        </button>
      </div>

      <MediaPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        acceptType="image"
        onSelectAssets={(assets) => {
          const picked = assets[0];
          if (picked?.id) {
            setValues((prev) => ({ ...prev, logoMediaId: picked.id }));
          }
          setPickerOpen(false);
        }}
      />
    </form>
  );
}
