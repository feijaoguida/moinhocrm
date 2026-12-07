"use client";

import type { ThemeKey } from "@/modules/themes/registry";
import {
  DEFAULT_THEME_TOKENS,
  FONT_PRESETS,
  FONT_PRESET_LABELS,
  RADIUS_PRESETS,
  RADIUS_PRESET_LABELS,
  type FontPreset,
  type RadiusPreset,
  type ThemeTokensInput,
} from "@/modules/themes/tokens";

const COLOR_FIELDS: Array<{
  key: keyof Pick<
    ThemeTokensInput,
    | "primary"
    | "onPrimary"
    | "primaryContainer"
    | "onPrimaryContainer"
    | "action"
    | "onAction"
    | "accent"
    | "surface"
    | "surfaceAlt"
    | "textSecondary"
    | "whatsapp"
  >;
  label: string;
}> = [
  { key: "primary", label: "Cor Primária (Cabeçalho/Rodapé)" },
  { key: "onPrimary", label: "Texto sobre Primária" },
  { key: "action", label: "Cor de Ação / Botões" },
  { key: "onAction", label: "Texto sobre Botão de Ação" },
  { key: "accent", label: "Cor de Destaque / Ícones" },
  { key: "primaryContainer", label: "Fundo Destaque Claro" },
  { key: "onPrimaryContainer", label: "Texto no Destaque Claro" },
  { key: "surface", label: "Fundo Principal" },
  { key: "surfaceAlt", label: "Fundo Alternativo / Cards" },
  { key: "textSecondary", label: "Texto Secundário" },
  { key: "whatsapp", label: "Cor Botão WhatsApp" },
];

export function ThemeTokensEditor({
  themeKey,
  tokens,
  onChange,
}: {
  themeKey: ThemeKey;
  tokens: ThemeTokensInput;
  onChange: (next: ThemeTokensInput) => void;
}) {
  const presetDefaults =
    DEFAULT_THEME_TOKENS[themeKey] ?? DEFAULT_THEME_TOKENS["industrial-default"];

  function updateField<K extends keyof ThemeTokensInput>(key: K, value: ThemeTokensInput[K]) {
    onChange({
      ...tokens,
      [key]: value,
    });
  }

  return (
    <div className="space-y-4 rounded-md border border-[#D4D6D9] bg-[#F8FAFC] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4D6D9] pb-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[#241F21]">
            Paleta de Cores & Tipografia Personalizada
          </p>
          <p className="text-xs text-[#5C5C5C]">
            Personalize cores hex (#RRGGBB), fontes e bordas sobre o tema base selecionado.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange({})}
          className="rounded border border-[#D4D6D9] bg-white px-3 py-1.5 text-xs font-semibold text-[#241F21] hover:bg-[#F2F3F4]"
        >
          Usar padrão do tema
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {COLOR_FIELDS.map((field) => {
          const currentValue =
            (tokens[field.key] as string | undefined) || presetDefaults[field.key];
          return (
            <label key={field.key} className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold uppercase text-[#5C5C5C]">
                {field.label}
              </span>
              <div className="flex items-center gap-2 rounded border border-[#D4D6D9] bg-white px-2 py-1.5">
                <input
                  type="color"
                  value={
                    /^#[0-9A-Fa-f]{6}$/.test(currentValue)
                      ? currentValue
                      : presetDefaults[field.key]
                  }
                  onChange={(e) => updateField(field.key, e.target.value.toUpperCase())}
                  className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                  aria-label={field.label}
                />
                <input
                  type="text"
                  value={currentValue}
                  onChange={(e) => updateField(field.key, e.target.value.toUpperCase())}
                  placeholder={presetDefaults[field.key]}
                  maxLength={7}
                  className="w-full font-mono text-xs text-[#241F21] focus:outline-none"
                />
              </div>
            </label>
          );
        })}
      </div>

      <div className="grid gap-4 pt-2 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase text-[#5C5C5C]">
            Preset de Tipografia
          </span>
          <select
            value={tokens.fontPreset || presetDefaults.fontPreset}
            onChange={(e) => updateField("fontPreset", e.target.value as FontPreset)}
            className="rounded-md border border-[#D4D6D9] bg-white px-3 py-2 text-sm text-[#241F21]"
          >
            {FONT_PRESETS.map((preset) => (
              <option key={preset} value={preset}>
                {FONT_PRESET_LABELS[preset]}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase text-[#5C5C5C]">
            Arredondamento de Bordas
          </span>
          <select
            value={tokens.radiusPreset || presetDefaults.radiusPreset}
            onChange={(e) => updateField("radiusPreset", e.target.value as RadiusPreset)}
            className="rounded-md border border-[#D4D6D9] bg-white px-3 py-2 text-sm text-[#241F21]"
          >
            {RADIUS_PRESETS.map((preset) => (
              <option key={preset} value={preset}>
                {RADIUS_PRESET_LABELS[preset]}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
