"use client";

import { useState, type ReactNode } from "react";
import { MediaPickerModal } from "@/components/admin/media-picker";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import type { SectionType } from "@/modules/page-builder/metadata";

export const MOINHO_IMAGE_PRESETS = [
  { label: "Planta Industrial (Hero)", url: "/images/moinho/hero-planta.jpg" },
  { label: "Equipe & Engenharia", url: "/images/moinho/equipe-engenharia.jpg" },
  { label: "Linha Completa Integrada", url: "/images/moinho/linha-integrada.jpg" },
  { label: "Moinho MM-500", url: "/images/moinho/moinho-mm500.jpg" },
  { label: "Misturador MH-1000", url: "/images/moinho/misturador-mh1000.jpg" },
  { label: "Silos & Fábrica Completa", url: "/images/moinho/silos-fabrica.jpg" },
  { label: "Moagem de Grãos", url: "/images/moinho/artigo-moagem.jpg" },
  { label: "Mistura Industrial", url: "/images/moinho/artigo-mistura.jpg" },
  { label: "Manutenção Preventiva", url: "/images/moinho/artigo-manutencao.jpg" },
] as const;

type JsonRecord = Record<string, unknown>;

function str(val: unknown): string {
  return typeof val === "string" ? val : "";
}

function num(val: unknown, fallback: number): number {
  return typeof val === "number" && Number.isFinite(val) ? val : fallback;
}

function obj(val: unknown): JsonRecord {
  return val && typeof val === "object" && !Array.isArray(val) ? (val as JsonRecord) : {};
}

function arr(val: unknown): JsonRecord[] {
  return Array.isArray(val)
    ? val.filter((item): item is JsonRecord => Boolean(item) && typeof item === "object")
    : [];
}

const inputCls =
  "w-full rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-white px-3 py-2 text-sm text-[var(--theme-on-surface,#241F21)] focus:border-[var(--theme-action,#F58321)] focus:outline-none focus:ring-1 focus:ring-[var(--theme-action,#F58321)]";
const labelCls =
  "block text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)]";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label className={labelCls}>{label}</label>
      {children}
    </div>
  );
}

function ImageField({
  label,
  url,
  alt,
  onUrlChange,
  onAltChange,
  hideAlt,
}: {
  label: string;
  url: string;
  alt?: string;
  onUrlChange: (next: string) => void;
  onAltChange?: (next: string) => void;
  hideAlt?: boolean;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <div className="space-y-2.5 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={labelCls}>{label}</span>
        <div className="flex items-center gap-1.5">
          {url ? (
            <button
              type="button"
              onClick={() => onUrlChange("")}
              className="rounded border border-red-200 bg-white px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
            >
              Limpar
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="rounded bg-[var(--theme-primary,#241F21)] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#2E282A]"
          >
            Biblioteca de Mídia
          </button>
        </div>
      </div>

      {url ? (
        <div className="overflow-hidden rounded border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-primary,#241F21)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={alt || label} className="h-28 w-full object-cover" />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="flex h-20 w-full items-center justify-center rounded border border-dashed border-[var(--theme-outline,#D4D6D9)] bg-white text-xs font-medium text-[var(--theme-text-secondary,#5C5C5C)] hover:border-[var(--theme-action,#F58321)] hover:text-[var(--theme-on-surface,#241F21)]"
        >
          Clique para escolher ou enviar uma imagem
        </button>
      )}

      <input
        type="text"
        value={url}
        onChange={(e) => onUrlChange(e.target.value)}
        placeholder="/api/media/... ou /images/moinho/hero-planta.jpg"
        className={inputCls}
      />

      {!hideAlt && onAltChange ? (
        <input
          type="text"
          value={alt ?? ""}
          onChange={(e) => onAltChange(e.target.value)}
          placeholder="Texto alternativo (acessibilidade / SEO)"
          className={inputCls}
        />
      ) : null}

      <MediaPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        mode="single"
        acceptType="image"
        presets={MOINHO_IMAGE_PRESETS}
        onSelectAssets={(selected) => {
          const asset = selected[0];
          if (!asset) return;
          onUrlChange(`/api/media/${asset.id}`);
          if (onAltChange && !alt && asset.altText) {
            onAltChange(asset.altText);
          }
        }}
        onSelectPresetUrl={(presetUrl, presetLabel) => {
          onUrlChange(presetUrl);
          if (onAltChange && !alt) {
            onAltChange(presetLabel);
          }
        }}
      />
    </div>
  );
}

function CtaField({
  title,
  value,
  optional,
  onChange,
}: {
  title: string;
  value: JsonRecord;
  optional?: boolean;
  onChange: (next: JsonRecord | undefined) => void;
}) {
  const ctaLabel = str(value.label);
  const ctaHref = str(value.href);

  return (
    <div className="space-y-2 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-3">
      <div className="flex items-center justify-between">
        <span className={labelCls}>{title}</span>
        {optional && (ctaLabel || ctaHref) ? (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="text-[11px] font-semibold text-red-700 hover:underline"
          >
            Remover botão
          </button>
        ) : null}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <input
          type="text"
          value={ctaLabel}
          onChange={(e) => {
            const nextLabel = e.target.value;
            if (optional && !nextLabel && !ctaHref) {
              onChange(undefined);
            } else {
              onChange({ label: nextLabel, href: ctaHref || "/contato" });
            }
          }}
          placeholder="Texto do botão"
          className={inputCls}
        />
        <input
          type="text"
          value={ctaHref}
          onChange={(e) => {
            const nextHref = e.target.value;
            if (optional && !ctaLabel && !nextHref) {
              onChange(undefined);
            } else {
              onChange({ label: ctaLabel || "Saiba mais", href: nextHref });
            }
          }}
          placeholder="/contato"
          className={inputCls}
        />
      </div>
    </div>
  );
}

export function getSectionSummary(type: string, rawData: unknown): string {
  const d = obj(rawData);
  const primary = str(d.headline) || str(d.heading) || str(d.eyebrow);
  if (primary) return primary;
  if (type === "gallery") return `${arr(d.items).length} imagem(ns)`;
  if (type === "faq") return `${arr(d.items).length} pergunta(s)`;
  return "Seção configurável";
}

export function renderSectionMiniPreview(type: string, rawData: unknown): ReactNode {
  const d = obj(rawData);

  switch (type) {
    case "hero": {
      const imageUrl = str(d.imageUrl);
      const eyebrow = str(d.eyebrow);
      const headline = str(d.headline) || "Hero Principal";
      const subheadline = str(d.subheadline);
      const primaryCta = obj(d.primaryCta);
      const secondaryCta = obj(d.secondaryCta);

      return (
        <div className="relative overflow-hidden rounded-md bg-[var(--theme-primary,#241F21)] p-4 text-white">
          {imageUrl ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt={headline}
                className="absolute inset-0 h-full w-full object-cover opacity-35"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#241F21] via-[#241F21]/85 to-[#241F21]/40" />
            </>
          ) : null}
          <div className="relative space-y-2">
            {eyebrow ? (
              <span className="inline-flex items-center gap-1.5 rounded border border-[#3E3739] bg-[#2E282A] px-2 py-0.5 text-[10px] font-semibold uppercase text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--theme-action,#F58321)]" />
                {eyebrow}
              </span>
            ) : null}
            <p className="font-display text-lg font-bold uppercase leading-tight">{headline}</p>
            {subheadline ? (
              <p className="line-clamp-2 text-xs text-[#D4D6D9]">{subheadline}</p>
            ) : null}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {str(primaryCta.label) ? (
                <span className="rounded bg-[var(--theme-action,#F58321)] px-2.5 py-1 text-[10px] font-bold text-[var(--theme-on-action,#241F21)]">
                  {str(primaryCta.label)}
                </span>
              ) : null}
              {str(secondaryCta.label) ? (
                <span className="rounded border border-[#3E3739] bg-[#2E282A] px-2.5 py-1 text-[10px] font-semibold text-white">
                  {str(secondaryCta.label)}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      );
    }

    case "image_text": {
      const imageUrl = str(d.imageUrl);
      const isLeft = str(d.imagePosition) === "left";
      return (
        <div className="grid grid-cols-12 items-center gap-3 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-3">
          <div className={`col-span-7 space-y-1 ${isLeft ? "order-2" : ""}`}>
            <p className="font-display text-base font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
              {str(d.heading) || "Imagem + Texto"}
            </p>
            <p className="line-clamp-3 text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
              {str(d.body)}
            </p>
          </div>
          <div
            className={`col-span-5 overflow-hidden rounded border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-primary,#241F21)] ${isLeft ? "order-1" : ""}`}
          >
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageUrl} alt={str(d.heading)} className="h-20 w-full object-cover" />
            ) : (
              <div className="flex h-20 items-center justify-center text-[10px] text-[#B8B5B7]">
                Sem imagem
              </div>
            )}
          </div>
        </div>
      );
    }

    case "features_grid": {
      const items = arr(d.items);
      return (
        <div className="space-y-2 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-3">
          <p className="font-display text-base font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
            {str(d.heading) || "Diferenciais"}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {items.slice(0, 3).map((item, idx) => (
              <div
                key={idx}
                className="rounded border border-[var(--theme-outline,#D4D6D9)] bg-white p-2"
              >
                <div className="mb-1 h-0.5 w-6 bg-[var(--theme-action,#F58321)]" />
                <p className="truncate text-xs font-semibold text-[var(--theme-on-surface,#241F21)]">
                  {str(item.title)}
                </p>
                <p className="line-clamp-2 text-[10px] text-[var(--theme-text-secondary,#5C5C5C)]">
                  {str(item.description)}
                </p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "process_steps": {
      const steps = arr(d.steps);
      return (
        <div className="space-y-2 rounded-md bg-[var(--theme-primary,#241F21)] p-3 text-white">
          <p className="font-display text-base font-bold uppercase">
            {str(d.heading) || "Etapas do Processo"}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {steps.slice(0, 4).map((step, idx) => (
              <div key={idx} className="rounded border border-[#3E3739] bg-[#2E282A] p-2">
                <span className="font-display text-sm font-bold text-[var(--theme-action,#F58321)]">
                  0{idx + 1}
                </span>
                <p className="truncate text-[11px] font-semibold">{str(step.title)}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "metrics": {
      const items = arr(d.items);
      return (
        <div className="space-y-2 rounded-md bg-[var(--theme-primary,#241F21)] p-3 text-white">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B8B5B7]">
            {str(d.heading) || "Indicadores"}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {items.slice(0, 4).map((item, idx) => (
              <div key={idx} className="rounded border border-[#3E3739] bg-[#2E282A] p-2">
                <p className="font-display text-lg font-bold text-[var(--theme-action,#F58321)]">
                  {str(item.value)}
                </p>
                <p className="truncate text-[10px] text-[#D4D6D9]">{str(item.label)}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "cta": {
      const primary = obj(d.primaryCta);
      return (
        <div className="flex items-center justify-between gap-3 rounded-md bg-[var(--theme-action,#F58321)] p-3 text-[var(--theme-on-action,#241F21)]">
          <div className="min-w-0">
            <p className="truncate font-display text-base font-bold uppercase">{str(d.heading)}</p>
            {str(d.description) ? <p className="truncate text-xs">{str(d.description)}</p> : null}
          </div>
          {str(primary.label) ? (
            <span className="shrink-0 rounded bg-[var(--theme-primary,#241F21)] px-2.5 py-1 text-[10px] font-semibold text-white">
              {str(primary.label)}
            </span>
          ) : null}
        </div>
      );
    }

    case "gallery": {
      const items = arr(d.items);
      return (
        <div className="space-y-2 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-3">
          <p className="font-display text-base font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
            {str(d.heading)}
          </p>
          <div className="grid grid-cols-4 gap-2">
            {items.slice(0, 4).map((item, idx) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={idx}
                src={str(item.imageUrl)}
                alt={str(item.alt)}
                className="h-12 w-full rounded border border-[var(--theme-outline,#D4D6D9)] object-cover"
              />
            ))}
          </div>
        </div>
      );
    }

    case "faq": {
      const items = arr(d.items);
      return (
        <div className="space-y-1.5 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-3">
          <p className="font-display text-base font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
            {str(d.heading)}
          </p>
          {items.slice(0, 2).map((item, idx) => (
            <div
              key={idx}
              className="rounded border border-[var(--theme-outline,#D4D6D9)] bg-white px-2.5 py-1.5"
            >
              <p className="truncate text-xs font-semibold text-[var(--theme-on-surface,#241F21)]">
                {str(item.question)}
              </p>
            </div>
          ))}
        </div>
      );
    }

    default:
      return (
        <div className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-3">
          <p className="font-display text-base font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
            {getSectionSummary(type, d)}
          </p>
          {str(d.subheading) || str(d.description) ? (
            <p className="mt-1 line-clamp-2 text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
              {str(d.subheading) || str(d.description)}
            </p>
          ) : null}
        </div>
      );
  }
}

export function SectionVisualForm({
  sectionType,
  data,
  onChange,
}: {
  sectionType: SectionType;
  data: JsonRecord;
  onChange: (next: JsonRecord) => void;
}) {
  function setField(key: string, value: unknown) {
    const next: JsonRecord = { ...data };
    if (value === undefined || value === "") {
      delete next[key];
    } else {
      next[key] = value;
    }
    onChange(next);
  }

  switch (sectionType) {
    case "hero":
      return (
        <div className="space-y-4">
          <Field label="Selo / Eyebrow (opcional)">
            <input
              type="text"
              value={str(data.eyebrow)}
              onChange={(e) => setField("eyebrow", e.target.value)}
              placeholder="Engenharia & Equipamentos Industriais"
              className={inputCls}
            />
          </Field>
          <Field label="Título Principal *">
            <input
              type="text"
              required
              value={str(data.headline)}
              onChange={(e) => setField("headline", e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Subtítulo">
            <textarea
              rows={3}
              value={str(data.subheadline)}
              onChange={(e) => setField("subheadline", e.target.value)}
              className={inputCls}
            />
          </Field>
          <ImageField
            label="Imagem de Fundo"
            url={str(data.imageUrl)}
            alt={str(data.imageAlt)}
            onUrlChange={(url) => setField("imageUrl", url)}
            onAltChange={(alt) => setField("imageAlt", alt)}
          />
          <CtaField
            title="Botão Principal (opcional)"
            value={obj(data.primaryCta)}
            optional
            onChange={(next) => setField("primaryCta", next)}
          />
          <CtaField
            title="Botão Secundário (opcional)"
            value={obj(data.secondaryCta)}
            optional
            onChange={(next) => setField("secondaryCta", next)}
          />
        </div>
      );

    case "image_text":
      return (
        <div className="space-y-4">
          <Field label="Título *">
            <input
              type="text"
              required
              value={str(data.heading)}
              onChange={(e) => setField("heading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Texto *">
            <textarea
              rows={4}
              required
              value={str(data.body)}
              onChange={(e) => setField("body", e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Posição da Imagem">
            <div className="grid grid-cols-2 gap-2">
              {(["left", "right"] as const).map((pos) => {
                const active = (str(data.imagePosition) || "right") === pos;
                return (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setField("imagePosition", pos)}
                    className={`rounded-md border px-3 py-2 text-xs font-semibold ${
                      active
                        ? "border-[var(--theme-action,#F58321)] bg-[var(--theme-action,#F58321)]/15 text-[var(--theme-on-surface,#241F21)]"
                        : "border-[var(--theme-outline,#D4D6D9)] bg-white text-[var(--theme-text-secondary,#5C5C5C)]"
                    }`}
                  >
                    {pos === "left" ? "Imagem à Esquerda" : "Imagem à Direita"}
                  </button>
                );
              })}
            </div>
          </Field>
          <ImageField
            label="Imagem do Bloco"
            url={str(data.imageUrl)}
            alt={str(data.imageAlt)}
            onUrlChange={(url) => setField("imageUrl", url)}
            onAltChange={(alt) => setField("imageAlt", alt)}
          />
          <CtaField
            title="Botão / Link (opcional)"
            value={obj(data.cta)}
            optional
            onChange={(next) => setField("cta", next)}
          />
        </div>
      );

    case "rich_text":
      return (
        <div className="space-y-4">
          <Field label="Título da Seção (opcional)">
            <input
              type="text"
              value={str(data.heading)}
              onChange={(e) => setField("heading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Conteúdo Formatado *">
            <RichTextEditor
              value={str(data.bodyHtml)}
              onChange={(html) => setField("bodyHtml", html)}
              placeholder="Digite o conteúdo editorial da seção..."
            />
          </Field>
        </div>
      );

    case "features_grid": {
      const items = arr(data.items);
      return (
        <div className="space-y-4">
          <Field label="Título *">
            <input
              type="text"
              required
              value={str(data.heading)}
              onChange={(e) => setField("heading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Subtítulo (opcional)">
            <input
              type="text"
              value={str(data.subheading)}
              onChange={(e) => setField("subheading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className={labelCls}>Itens ({items.length})</span>
              <button
                type="button"
                onClick={() =>
                  setField("items", [
                    ...items,
                    { title: "Novo Diferencial", description: "Descrição técnica do item." },
                  ])
                }
                className="rounded border border-[var(--theme-action,#F58321)] bg-[var(--theme-action,#F58321)]/15 px-2.5 py-1 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-action,#F58321)]/25"
              >
                + Adicionar item
              </button>
            </div>
            {items.map((item, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[var(--theme-action,#A34C00)]">
                    Item #{idx + 1}
                  </span>
                  <div className="flex gap-1">
                    {idx > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...items];
                          [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                          setField("items", next);
                        }}
                        className="rounded border border-[var(--theme-outline,#D4D6D9)] bg-white px-1.5 py-0.5 text-[10px]"
                      >
                        ↑
                      </button>
                    ) : null}
                    {idx < items.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...items];
                          [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                          setField("items", next);
                        }}
                        className="rounded border border-[var(--theme-outline,#D4D6D9)] bg-white px-1.5 py-0.5 text-[10px]"
                      >
                        ↓
                      </button>
                    ) : null}
                    {items.length > 1 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setField(
                            "items",
                            items.filter((_, i) => i !== idx),
                          )
                        }
                        className="rounded border border-red-300 bg-white px-1.5 py-0.5 text-[10px] text-red-700"
                      >
                        Remover
                      </button>
                    ) : null}
                  </div>
                </div>
                <input
                  type="text"
                  value={str(item.title)}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, title: e.target.value };
                    setField("items", next);
                  }}
                  placeholder="Título"
                  className={inputCls}
                />
                <textarea
                  rows={2}
                  value={str(item.description)}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, description: e.target.value };
                    setField("items", next);
                  }}
                  placeholder="Descrição"
                  className={inputCls}
                />
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "process_steps": {
      const steps = arr(data.steps);
      return (
        <div className="space-y-4">
          <Field label="Título do Fluxo *">
            <input
              type="text"
              required
              value={str(data.heading)}
              onChange={(e) => setField("heading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className={labelCls}>Etapas ({steps.length})</span>
              <button
                type="button"
                onClick={() =>
                  setField("steps", [
                    ...steps,
                    { title: `Etapa ${steps.length + 1}`, description: "Descrição da etapa." },
                  ])
                }
                className="rounded border border-[var(--theme-action,#F58321)] bg-[var(--theme-action,#F58321)]/15 px-2.5 py-1 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
              >
                + Adicionar etapa
              </button>
            </div>
            {steps.map((step, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[var(--theme-action,#A34C00)]">
                    Etapa 0{idx + 1}
                  </span>
                  <div className="flex gap-1">
                    {idx > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...steps];
                          [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                          setField("steps", next);
                        }}
                        className="rounded border border-[var(--theme-outline,#D4D6D9)] bg-white px-1.5 py-0.5 text-[10px]"
                      >
                        ↑
                      </button>
                    ) : null}
                    {idx < steps.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...steps];
                          [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                          setField("steps", next);
                        }}
                        className="rounded border border-[var(--theme-outline,#D4D6D9)] bg-white px-1.5 py-0.5 text-[10px]"
                      >
                        ↓
                      </button>
                    ) : null}
                    {steps.length > 1 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setField(
                            "steps",
                            steps.filter((_, i) => i !== idx),
                          )
                        }
                        className="rounded border border-red-300 bg-white px-1.5 py-0.5 text-[10px] text-red-700"
                      >
                        Remover
                      </button>
                    ) : null}
                  </div>
                </div>
                <input
                  type="text"
                  value={str(step.title)}
                  onChange={(e) => {
                    const next = [...steps];
                    next[idx] = { ...step, title: e.target.value };
                    setField("steps", next);
                  }}
                  placeholder="Título da etapa"
                  className={inputCls}
                />
                <textarea
                  rows={2}
                  value={str(step.description)}
                  onChange={(e) => {
                    const next = [...steps];
                    next[idx] = { ...step, description: e.target.value };
                    setField("steps", next);
                  }}
                  placeholder="Descrição"
                  className={inputCls}
                />
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "metrics": {
      const items = arr(data.items);
      return (
        <div className="space-y-4">
          <Field label="Título da Seção *">
            <input
              type="text"
              required
              value={str(data.heading)}
              onChange={(e) => setField("heading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className={labelCls}>Indicadores ({items.length})</span>
              <button
                type="button"
                onClick={() =>
                  setField("items", [
                    ...items,
                    { value: "100%", label: "Novo Indicador", note: "" },
                  ])
                }
                className="rounded border border-[var(--theme-action,#F58321)] bg-[var(--theme-action,#F58321)]/15 px-2.5 py-1 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
              >
                + Adicionar número
              </button>
            </div>
            {items.map((item, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[var(--theme-action,#A34C00)]">
                    Indicador #{idx + 1}
                  </span>
                  {items.length > 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setField(
                          "items",
                          items.filter((_, i) => i !== idx),
                        )
                      }
                      className="rounded border border-red-300 bg-white px-1.5 py-0.5 text-[10px] text-red-700"
                    >
                      Remover
                    </button>
                  ) : null}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={str(item.value)}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...item, value: e.target.value };
                      setField("items", next);
                    }}
                    placeholder="Ex: +18"
                    className={inputCls}
                  />
                  <input
                    type="text"
                    value={str(item.label)}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...item, label: e.target.value };
                      setField("items", next);
                    }}
                    placeholder="Rótulo"
                    className={inputCls}
                  />
                </div>
                <input
                  type="text"
                  value={str(item.note)}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, note: e.target.value || undefined };
                    setField("items", next);
                  }}
                  placeholder="Observação curta (opcional)"
                  className={inputCls}
                />
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "cta":
      return (
        <div className="space-y-4">
          <Field label="Chamada Principal *">
            <input
              type="text"
              required
              value={str(data.heading)}
              onChange={(e) => setField("heading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Descrição">
            <textarea
              rows={2}
              value={str(data.description)}
              onChange={(e) => setField("description", e.target.value)}
              className={inputCls}
            />
          </Field>
          <CtaField
            title="Botão Principal *"
            value={obj(data.primaryCta)}
            onChange={(next) => setField("primaryCta", next)}
          />
          <CtaField
            title="Botão Secundário (opcional)"
            value={obj(data.secondaryCta)}
            optional
            onChange={(next) => setField("secondaryCta", next)}
          />
        </div>
      );

    case "faq": {
      const items = arr(data.items);
      return (
        <div className="space-y-4">
          <Field label="Título da Seção *">
            <input
              type="text"
              required
              value={str(data.heading)}
              onChange={(e) => setField("heading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className={labelCls}>Perguntas ({items.length})</span>
              <button
                type="button"
                onClick={() =>
                  setField("items", [
                    ...items,
                    { question: "Nova pergunta frequente?", answer: "Resposta objetiva." },
                  ])
                }
                className="rounded border border-[var(--theme-action,#F58321)] bg-[var(--theme-action,#F58321)]/15 px-2.5 py-1 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
              >
                + Adicionar pergunta
              </button>
            </div>
            {items.map((item, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[var(--theme-action,#A34C00)]">
                    Pergunta #{idx + 1}
                  </span>
                  {items.length > 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setField(
                          "items",
                          items.filter((_, i) => i !== idx),
                        )
                      }
                      className="rounded border border-red-300 bg-white px-1.5 py-0.5 text-[10px] text-red-700"
                    >
                      Remover
                    </button>
                  ) : null}
                </div>
                <input
                  type="text"
                  value={str(item.question)}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, question: e.target.value };
                    setField("items", next);
                  }}
                  placeholder="Pergunta"
                  className={inputCls}
                />
                <textarea
                  rows={2}
                  value={str(item.answer)}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, answer: e.target.value };
                    setField("items", next);
                  }}
                  placeholder="Resposta"
                  className={inputCls}
                />
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "gallery": {
      const items = arr(data.items);
      return (
        <div className="space-y-4">
          <Field label="Título da Galeria *">
            <input
              type="text"
              required
              value={str(data.heading)}
              onChange={(e) => setField("heading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className={labelCls}>Imagens ({items.length})</span>
              <button
                type="button"
                onClick={() =>
                  setField("items", [
                    ...items,
                    {
                      imageUrl: "/images/moinho/moinho-mm500.jpg",
                      alt: "Equipamento Moinho Máquinas",
                      caption: "",
                    },
                  ])
                }
                className="rounded border border-[var(--theme-action,#F58321)] bg-[var(--theme-action,#F58321)]/15 px-2.5 py-1 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
              >
                + Adicionar imagem
              </button>
            </div>
            {items.map((item, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[var(--theme-action,#A34C00)]">
                    Foto #{idx + 1}
                  </span>
                  {items.length > 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setField(
                          "items",
                          items.filter((_, i) => i !== idx),
                        )
                      }
                      className="rounded border border-red-300 bg-white px-1.5 py-0.5 text-[10px] text-red-700"
                    >
                      Remover
                    </button>
                  ) : null}
                </div>
                <select
                  aria-label={`Escolher imagem ${idx + 1}`}
                  value={str(item.imageUrl)}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, imageUrl: e.target.value };
                    setField("items", next);
                  }}
                  className={inputCls}
                >
                  <option value="">Selecionar imagem do acervo...</option>
                  {MOINHO_IMAGE_PRESETS.map((p) => (
                    <option key={p.url} value={p.url}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={str(item.imageUrl)}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, imageUrl: e.target.value };
                    setField("items", next);
                  }}
                  placeholder="URL da imagem"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={str(item.alt)}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, alt: e.target.value };
                    setField("items", next);
                  }}
                  placeholder="Texto alternativo *"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={str(item.caption)}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, caption: e.target.value || undefined };
                    setField("items", next);
                  }}
                  placeholder="Legenda (opcional)"
                  className={inputCls}
                />
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "video":
      return (
        <div className="space-y-4">
          <Field label="Título *">
            <input
              type="text"
              required
              value={str(data.heading)}
              onChange={(e) => setField("heading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Descrição">
            <textarea
              rows={2}
              value={str(data.description)}
              onChange={(e) => setField("description", e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="URL do Vídeo (HTTPS) *">
            <input
              type="url"
              required
              value={str(data.videoUrl)}
              onChange={(e) => setField("videoUrl", e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className={inputCls}
            />
          </Field>
          <Field label="Texto Alternativo">
            <input
              type="text"
              value={str(data.posterAlt)}
              onChange={(e) => setField("posterAlt", e.target.value)}
              className={inputCls}
            />
          </Field>
        </div>
      );

    case "products_grid":
      return (
        <div className="space-y-4">
          <Field label="Título *">
            <input
              type="text"
              required
              value={str(data.heading)}
              onChange={(e) => setField("heading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Subtítulo">
            <input
              type="text"
              value={str(data.subheading)}
              onChange={(e) => setField("subheading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Slug da Categoria (opcional)">
              <input
                type="text"
                value={str(data.categorySlug)}
                onChange={(e) => setField("categorySlug", e.target.value)}
                placeholder="ex: moinhos"
                className={inputCls}
              />
            </Field>
            <Field label="Máximo de itens (1-12)">
              <input
                type="number"
                min={1}
                max={12}
                value={num(data.maxItems, 6)}
                onChange={(e) =>
                  setField("maxItems", Math.min(12, Math.max(1, Number(e.target.value) || 6)))
                }
                className={inputCls}
              />
            </Field>
          </div>
          <CtaField
            title="Botão (opcional)"
            value={obj(data.cta)}
            optional
            onChange={(next) => setField("cta", next)}
          />
        </div>
      );

    case "categories_grid":
    case "project_cases":
      return (
        <div className="space-y-4">
          <Field label="Título *">
            <input
              type="text"
              required
              value={str(data.heading)}
              onChange={(e) => setField("heading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Subtítulo">
            <input
              type="text"
              value={str(data.subheading)}
              onChange={(e) => setField("subheading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Máximo de itens (1-12)">
            <input
              type="number"
              min={1}
              max={12}
              value={num(data.maxItems, 6)}
              onChange={(e) =>
                setField("maxItems", Math.min(12, Math.max(1, Number(e.target.value) || 6)))
              }
              className={inputCls}
            />
          </Field>
        </div>
      );

    case "client_logos": {
      const items = arr(data.items);
      return (
        <div className="space-y-4">
          <Field label="Título *">
            <input
              type="text"
              required
              value={str(data.heading)}
              onChange={(e) => setField("heading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className={labelCls}>Logos ({items.length})</span>
              <button
                type="button"
                onClick={() =>
                  setField("items", [
                    ...items,
                    { name: "Cliente", logoUrl: "/images/moinho/logo-moinho.webp" },
                  ])
                }
                className="rounded border border-[var(--theme-action,#F58321)] bg-[var(--theme-action,#F58321)]/15 px-2.5 py-1 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]"
              >
                + Adicionar logo
              </button>
            </div>
            {items.map((item, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[var(--theme-action,#A34C00)]">
                    Logo #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setField(
                        "items",
                        items.filter((_, i) => i !== idx),
                      )
                    }
                    className="rounded border border-red-300 bg-white px-1.5 py-0.5 text-[10px] text-red-700"
                  >
                    Remover
                  </button>
                </div>
                <input
                  type="text"
                  value={str(item.name)}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, name: e.target.value };
                    setField("items", next);
                  }}
                  placeholder="Nome da empresa"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={str(item.logoUrl)}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, logoUrl: e.target.value };
                    setField("items", next);
                  }}
                  placeholder="/images/moinho/logo-moinho.webp"
                  className={inputCls}
                />
              </div>
            ))}
          </div>
        </div>
      );
    }
    case "articles_grid":
      return (
        <div className="space-y-4">
          <Field label="Título *">
            <input
              type="text"
              required
              value={str(data.heading)}
              onChange={(e) => setField("heading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Subtítulo (opcional)">
            <input
              type="text"
              value={str(data.subheading)}
              onChange={(e) => setField("subheading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Quantidade máxima de artigos (1–12)">
            <input
              type="number"
              min={1}
              max={12}
              value={num(data.maxItems, 3)}
              onChange={(e) => setField("maxItems", Number(e.target.value) || 3)}
              className={inputCls}
            />
          </Field>
          <CtaField
            title="Botão Ver Todos (opcional)"
            value={obj(data.cta)}
            optional
            onChange={(next) => setField("cta", next)}
          />
        </div>
      );
    case "segments_showcase": {
      const items = arr(data.items);
      return (
        <div className="space-y-4">
          <Field label="Título *">
            <input
              type="text"
              required
              value={str(data.heading)}
              onChange={(e) => setField("heading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Subtítulo (opcional)">
            <textarea
              rows={2}
              value={str(data.subheading)}
              onChange={(e) => setField("subheading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <div className="space-y-2 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-3">
            <div className="flex items-center justify-between">
              <span className={labelCls}>Segmentos ({items.length})</span>
              <button
                type="button"
                onClick={() =>
                  setField("items", [
                    ...items,
                    {
                      key: `segmento-${items.length + 1}`,
                      label: "Novo Segmento",
                      title: "Título do segmento",
                      summary: "Resumo de aplicação.",
                    },
                  ])
                }
                className="rounded bg-[var(--theme-primary,#241F21)] px-2.5 py-1 text-[11px] font-semibold text-white"
              >
                + Adicionar
              </button>
            </div>
            {items.map((item, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded border border-[var(--theme-outline,#D4D6D9)] bg-white p-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--theme-text-secondary,#5C5C5C)]">
                    Segmento #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setField(
                        "items",
                        items.filter((_, itemIdx) => itemIdx !== idx),
                      )
                    }
                    className="text-[11px] font-semibold text-red-700 hover:underline"
                  >
                    Remover
                  </button>
                </div>
                <input
                  type="text"
                  value={str(item.label)}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, label: e.target.value };
                    setField("items", next);
                  }}
                  placeholder="Rótulo da aba/card"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={str(item.title)}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, title: e.target.value };
                    setField("items", next);
                  }}
                  placeholder="Título"
                  className={inputCls}
                />
                <textarea
                  rows={2}
                  value={str(item.summary)}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, summary: e.target.value };
                    setField("items", next);
                  }}
                  placeholder="Resumo"
                  className={inputCls}
                />
              </div>
            ))}
          </div>
        </div>
      );
    }
    case "quote_form":
      return (
        <div className="space-y-4">
          <Field label="Título da Seção *">
            <input
              type="text"
              required
              value={str(data.heading)}
              onChange={(e) => setField("heading", e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Descrição">
            <textarea
              rows={3}
              value={str(data.description)}
              onChange={(e) => setField("description", e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Título do Bloco WhatsApp (opcional)">
            <input
              type="text"
              value={str(data.calloutTitle)}
              onChange={(e) => setField("calloutTitle", e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Texto do Botão Enviar">
            <input
              type="text"
              value={str(data.submitLabel)}
              onChange={(e) => setField("submitLabel", e.target.value)}
              placeholder="Enviar solicitação de orçamento"
              className={inputCls}
            />
          </Field>
        </div>
      );
  }
}
