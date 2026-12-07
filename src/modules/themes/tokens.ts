import { z } from "zod";
import type { ThemeKey } from "@/modules/themes/registry";

export const FONT_PRESETS = [
  "rkspace-geometric",
  "industrial-condensed",
  "clean-modern",
  "editorial-sans",
  "tech-mono",
] as const;

export type FontPreset = (typeof FONT_PRESETS)[number];

export const FONT_PRESET_LABELS: Record<FontPreset, string> = {
  "rkspace-geometric": "RKSpace Geométrica (Sora + Inter)",
  "industrial-condensed": "Industrial Condensada (Barlow Condensed + Inter)",
  "clean-modern": "Corporativa Limpa (Wix Madefor + Instrument Sans)",
  "editorial-sans": "Editorial Moderna (Inter + Instrument Sans)",
  "tech-mono": "Técnica & Engenharia (Wix Madefor + Red Hat Mono)",
};

export const RADIUS_PRESETS = ["sharp", "rounded", "pill"] as const;

export type RadiusPreset = (typeof RADIUS_PRESETS)[number];

export const RADIUS_PRESET_LABELS: Record<RadiusPreset, string> = {
  sharp: "Reto Industrial (4px)",
  rounded: "Arredondado Moderno (12px)",
  pill: "Suave / Pill (20px)",
};

export const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Cor inválida. Utilize formato hexadecimal #RRGGBB.")
  .transform((v) => v.toUpperCase());

export const themeTokensSchema = z
  .object({
    primary: hexColorSchema.optional(),
    onPrimary: hexColorSchema.optional(),
    primaryContainer: hexColorSchema.optional(),
    onPrimaryContainer: hexColorSchema.optional(),
    action: hexColorSchema.optional(),
    onAction: hexColorSchema.optional(),
    accent: hexColorSchema.optional(),
    onAccent: hexColorSchema.optional(),
    surface: hexColorSchema.optional(),
    onSurface: hexColorSchema.optional(),
    surfaceAlt: hexColorSchema.optional(),
    outline: hexColorSchema.optional(),
    outlineSubtle: hexColorSchema.optional(),
    textSecondary: hexColorSchema.optional(),
    textMuted: hexColorSchema.optional(),
    whatsapp: hexColorSchema.optional(),
    onWhatsapp: hexColorSchema.optional(),
    fontPreset: z.enum(FONT_PRESETS).optional(),
    radiusPreset: z.enum(RADIUS_PRESETS).optional(),
  })
  .strict();

export type ThemeTokensInput = z.infer<typeof themeTokensSchema>;

export interface ResolvedThemeTokens {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  action: string;
  onAction: string;
  accent: string;
  onAccent: string;
  surface: string;
  onSurface: string;
  surfaceAlt: string;
  outline: string;
  outlineSubtle: string;
  textSecondary: string;
  textMuted: string;
  whatsapp: string;
  onWhatsapp: string;
  fontPreset: FontPreset;
  radiusPreset: RadiusPreset;
}

export const DEFAULT_THEME_TOKENS: Record<ThemeKey, ResolvedThemeTokens> = {
  "rkspace-saas": {
    primary: "#11182E",
    onPrimary: "#FFFFFF",
    primaryContainer: "#1B2547",
    onPrimaryContainer: "#FFFFFF",
    action: "#2563EB",
    onAction: "#FFFFFF",
    accent: "#6657E8",
    onAccent: "#FFFFFF",
    surface: "#FFFFFF",
    onSurface: "#11182E",
    surfaceAlt: "#F5F7FB",
    outline: "#DCE3F1",
    outlineSubtle: "#E8EDF7",
    textSecondary: "#475569",
    textMuted: "#64748B",
    whatsapp: "#15803D",
    onWhatsapp: "#FFFFFF",
    fontPreset: "rkspace-geometric",
    radiusPreset: "rounded",
  },
  "industrial-default": {
    primary: "#241F21",
    onPrimary: "#FFFFFF",
    primaryContainer: "#2E282A",
    onPrimaryContainer: "#FFFFFF",
    action: "#F58321",
    onAction: "#241F21",
    accent: "#F58321",
    onAccent: "#241F21",
    surface: "#FFFFFF",
    onSurface: "#241F21",
    surfaceAlt: "#F2F3F4",
    outline: "#D4D6D9",
    outlineSubtle: "#E5E7EB",
    textSecondary: "#5C5C5C",
    textMuted: "#737373",
    whatsapp: "#15803D",
    onWhatsapp: "#FFFFFF",
    fontPreset: "industrial-condensed",
    radiusPreset: "sharp",
  },
  "aqua-clean": {
    primary: "#0B2D6B",
    onPrimary: "#FFFFFF",
    primaryContainer: "#E6F4FF",
    onPrimaryContainer: "#0B2D6B",
    action: "#005BC0",
    onAction: "#FFFFFF",
    accent: "#25B8E8",
    onAccent: "#FFFFFF",
    surface: "#FFFFFF",
    onSurface: "#0B2D6B",
    surfaceAlt: "#F8FAFC",
    outline: "#C0C7D6",
    outlineSubtle: "#DCE2F3",
    textSecondary: "#404754",
    textMuted: "#585F6C",
    whatsapp: "#15803D",
    onWhatsapp: "#FFFFFF",
    fontPreset: "clean-modern",
    radiusPreset: "rounded",
  },
};

export function parseThemeTokens(raw: unknown): ThemeTokensInput | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }
  const parsed = themeTokensSchema.safeParse(raw);
  if (!parsed.success) {
    return null;
  }
  return parsed.data;
}

export function resolveThemeTokens(themeKey: ThemeKey, rawTokens?: unknown): ResolvedThemeTokens {
  const base = DEFAULT_THEME_TOKENS[themeKey] ?? DEFAULT_THEME_TOKENS["industrial-default"];
  const parsed = parseThemeTokens(rawTokens);
  if (!parsed) {
    return { ...base };
  }

  return {
    primary: parsed.primary ?? base.primary,
    onPrimary: parsed.onPrimary ?? base.onPrimary,
    primaryContainer: parsed.primaryContainer ?? base.primaryContainer,
    onPrimaryContainer: parsed.onPrimaryContainer ?? base.onPrimaryContainer,
    action: parsed.action ?? base.action,
    onAction: parsed.onAction ?? base.onAction,
    accent: parsed.accent ?? base.accent,
    onAccent: parsed.onAccent ?? base.onAccent,
    surface: parsed.surface ?? base.surface,
    onSurface: parsed.onSurface ?? base.onSurface,
    surfaceAlt: parsed.surfaceAlt ?? base.surfaceAlt,
    outline: parsed.outline ?? base.outline,
    outlineSubtle: parsed.outlineSubtle ?? base.outlineSubtle,
    textSecondary: parsed.textSecondary ?? base.textSecondary,
    textMuted: parsed.textMuted ?? base.textMuted,
    whatsapp: parsed.whatsapp ?? base.whatsapp,
    onWhatsapp: parsed.onWhatsapp ?? base.onWhatsapp,
    fontPreset: parsed.fontPreset ?? base.fontPreset,
    radiusPreset: parsed.radiusPreset ?? base.radiusPreset,
  };
}

function fontVarsForPreset(preset: FontPreset): { display: string; sans: string } {
  switch (preset) {
    case "rkspace-geometric":
      return {
        display: "var(--font-sora), sans-serif",
        sans: "var(--font-inter), sans-serif",
      };
    case "clean-modern":
      return {
        display: "var(--font-wix-madefor), sans-serif",
        sans: "var(--font-instrument-sans), sans-serif",
      };
    case "editorial-sans":
      return {
        display: "var(--font-inter), sans-serif",
        sans: "var(--font-instrument-sans), sans-serif",
      };
    case "tech-mono":
      return {
        display: "var(--font-wix-madefor), sans-serif",
        sans: "var(--font-inter), sans-serif",
      };
    case "industrial-condensed":
    default:
      return {
        display: "var(--font-barlow-condensed), sans-serif",
        sans: "var(--font-inter), sans-serif",
      };
  }
}

function radiusVarsForPreset(preset: RadiusPreset): { md: string; lg: string } {
  switch (preset) {
    case "sharp":
      return { md: "4px", lg: "8px" };
    case "pill":
      return { md: "16px", lg: "24px" };
    case "rounded":
    default:
      return { md: "10px", lg: "16px" };
  }
}

export function buildThemeCssVars(themeKey: ThemeKey, rawTokens?: unknown): Record<string, string> {
  const resolved = resolveThemeTokens(themeKey, rawTokens);
  const fonts = fontVarsForPreset(resolved.fontPreset);
  const radius = radiusVarsForPreset(resolved.radiusPreset);

  return {
    "--theme-primary": resolved.primary,
    "--theme-on-primary": resolved.onPrimary,
    "--theme-primary-container": resolved.primaryContainer,
    "--theme-on-primary-container": resolved.onPrimaryContainer,
    "--theme-action": resolved.action,
    "--theme-on-action": resolved.onAction,
    "--theme-accent": resolved.accent,
    "--theme-on-accent": resolved.onAccent,
    "--theme-cyan": "#22C6D8",
    "--theme-gradient": `linear-gradient(135deg, ${resolved.action} 0%, ${resolved.accent} 100%)`,
    "--theme-surface": resolved.surface,
    "--theme-on-surface": resolved.onSurface,
    "--theme-surface-alt": resolved.surfaceAlt,
    "--theme-outline": resolved.outline,
    "--theme-outline-subtle": resolved.outlineSubtle,
    "--theme-text-secondary": resolved.textSecondary,
    "--theme-text-muted": resolved.textMuted,
    "--theme-whatsapp": resolved.whatsapp,
    "--theme-on-whatsapp": resolved.onWhatsapp,
    "--font-display": fonts.display,
    "--font-sans": fonts.sans,
    "--theme-radius-md": radius.md,
    "--theme-radius-lg": radius.lg,
  };
}
