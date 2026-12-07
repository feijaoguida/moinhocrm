"use client";

import { useState } from "react";
import { AiAssistButton } from "@/components/admin/ai-assist-button";
import { MediaPickerModal } from "@/components/admin/media-picker";

export interface SeoFieldsValue {
  seoTitle: string;
  seoDescription: string;
  canonicalUrl?: string;
  ogImageUrl?: string;
  robotsIndex: boolean;
  robotsFollow: boolean;
}

export function SeoFieldsPanel({
  value,
  onChange,
  fallbackTitle,
  fallbackDescription,
  previewPath,
  showCanonical = false,
  showOgImage = false,
  aiAssistSlot,
}: {
  value: SeoFieldsValue;
  onChange: (next: SeoFieldsValue) => void;
  fallbackTitle: string;
  fallbackDescription?: string;
  previewPath: string;
  showCanonical?: boolean;
  showOgImage?: boolean;
  aiAssistSlot?: React.ReactNode;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);

  const effectiveTitle = (value.seoTitle.trim() || fallbackTitle || "Título da página").slice(
    0,
    90,
  );
  const effectiveDescription = (
    value.seoDescription.trim() ||
    fallbackDescription ||
    "Descrição exibida nos resultados de busca e compartilhamentos."
  ).slice(0, 180);

  const titleLen = value.seoTitle.trim().length;
  const descLen = value.seoDescription.trim().length;

  const warnings: string[] = [];
  if (!value.seoTitle.trim()) {
    warnings.push("Título SEO vazio: será usado o título principal como fallback.");
  } else if (titleLen > 60) {
    warnings.push(`Título SEO longo (${titleLen} chars; recomendado até 60).`);
  }
  if (!value.seoDescription.trim()) {
    warnings.push("Meta description vazia: preencha para melhorar a taxa de clique.");
  } else if (descLen > 155) {
    warnings.push(`Meta description longa (${descLen} chars; recomendado até 155).`);
  }
  if (!value.robotsIndex) {
    warnings.push(
      "Conteúdo marcado como noindex: não aparecerá no sitemap.xml nem nos buscadores.",
    );
  }

  const inputCls =
    "mt-1 w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none focus:ring-1 focus:ring-[var(--theme-action,#F58321)]";

  return (
    <div className="space-y-4 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--theme-on-surface,#241F21)]">
            SEO, Indexação & Compartilhamento
          </p>
          <p className="text-[11px] text-[var(--theme-text-secondary,#5C5C5C)]">
            Configure como esta página aparece no Google, WhatsApp e LinkedIn.
          </p>
        </div>
        {aiAssistSlot ?? (
          <AiAssistButton
            taskType="seo_metadata"
            topic={fallbackTitle}
            originalText={fallbackDescription}
            label="✨ Sugerir SEO com IA"
            onApply={(output) => {
              onChange({
                ...value,
                seoTitle: typeof output.seoTitle === "string" ? output.seoTitle : value.seoTitle,
                seoDescription:
                  typeof output.seoDescription === "string"
                    ? output.seoDescription
                    : value.seoDescription,
              });
            }}
          />
        )}
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
            Título SEO
          </label>
          <span
            className={`text-[11px] font-semibold tabular-nums ${
              titleLen > 60 ? "text-amber-700" : "text-[var(--theme-text-secondary,#5C5C5C)]"
            }`}
          >
            {titleLen}/60
          </span>
        </div>
        <input
          value={value.seoTitle}
          onChange={(e) => onChange({ ...value, seoTitle: e.target.value })}
          placeholder={fallbackTitle || "Título otimizado para busca"}
          maxLength={160}
          className={inputCls}
        />
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
            Meta Description
          </label>
          <span
            className={`text-[11px] font-semibold tabular-nums ${
              descLen > 155 ? "text-amber-700" : "text-[var(--theme-text-secondary,#5C5C5C)]"
            }`}
          >
            {descLen}/155
          </span>
        </div>
        <textarea
          rows={3}
          value={value.seoDescription}
          onChange={(e) => onChange({ ...value, seoDescription: e.target.value })}
          placeholder="Resumo objetivo e factual exibido nos resultados de busca..."
          maxLength={320}
          className={inputCls}
        />
      </div>

      {showCanonical ? (
        <div>
          <label className="block text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
            URL Canônica (opcional)
          </label>
          <input
            value={value.canonicalUrl ?? ""}
            onChange={(e) => onChange({ ...value, canonicalUrl: e.target.value })}
            placeholder="Deixe vazio para usar a URL padrão da página"
            className={`${inputCls} font-mono text-xs`}
          />
        </div>
      ) : null}

      {showOgImage ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase text-[var(--theme-text-secondary,#5C5C5C)]">
              Imagem Social (Open Graph)
            </label>
            <div className="flex items-center gap-1.5">
              {value.ogImageUrl ? (
                <button
                  type="button"
                  onClick={() => onChange({ ...value, ogImageUrl: "" })}
                  className="text-[11px] font-semibold text-red-700 hover:underline"
                >
                  Remover
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="rounded bg-[var(--theme-primary,#241F21)] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#2E282A]"
              >
                Escolher mídia
              </button>
            </div>
          </div>
          {value.ogImageUrl ? (
            <div className="overflow-hidden rounded border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-primary,#241F21)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={value.ogImageUrl}
                alt="Preview Open Graph"
                className="h-28 w-full object-cover"
              />
            </div>
          ) : null}
          <input
            value={value.ogImageUrl ?? ""}
            onChange={(e) => onChange({ ...value, ogImageUrl: e.target.value })}
            placeholder="/api/media/... ou https://..."
            className={`${inputCls} font-mono text-xs`}
          />
          <MediaPickerModal
            open={pickerOpen}
            onClose={() => setPickerOpen(false)}
            mode="single"
            acceptType="image"
            onSelectAssets={(selected) => {
              const asset = selected[0];
              if (asset) {
                onChange({ ...value, ogImageUrl: `/api/media/${asset.id}` });
              }
            }}
          />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-5 pt-1">
        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]">
          <input
            type="checkbox"
            checked={value.robotsIndex}
            onChange={(e) => onChange({ ...value, robotsIndex: e.target.checked })}
          />
          <span>Permitir indexação (index)</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]">
          <input
            type="checkbox"
            checked={value.robotsFollow}
            onChange={(e) => onChange({ ...value, robotsFollow: e.target.checked })}
          />
          <span>Seguir links (follow)</span>
        </label>
      </div>

      {warnings.length > 0 ? (
        <ul className="list-disc space-y-1 rounded border border-amber-200 bg-amber-50 px-6 py-2 text-[11px] text-amber-900">
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      ) : null}

      {/* Google SERP + Social Approximate Preview */}
      <div className="space-y-2 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white p-3.5">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
          Pré-visualização aproximada (Google / Compartilhamento)
        </p>
        <p className="truncate font-mono text-[11px] text-emerald-700">
          https://seudominio.com.br{previewPath.startsWith("/") ? previewPath : `/${previewPath}`}
        </p>
        <p className="line-clamp-1 text-sm font-semibold text-[#1a0dab]">{effectiveTitle}</p>
        <p className="line-clamp-2 text-xs leading-relaxed text-[#4d5156]">
          {effectiveDescription}
        </p>
        <p className="text-[10px] text-[#8C8789]">
          Exibição final sujeita ao algoritmo do buscador e cache externo das plataformas.
        </p>
      </div>
    </div>
  );
}
