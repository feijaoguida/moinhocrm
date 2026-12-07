export const THEME_KEYS = ["rkspace-saas", "industrial-default", "aqua-clean"] as const;

export type ThemeKey = (typeof THEME_KEYS)[number];

export interface ThemeDefinition {
  key: ThemeKey;
  label: string;
  description: string;
  defaultLightLogo: string | null;
  defaultDarkLogo: string | null;
}

export const THEME_DEFINITIONS: Record<ThemeKey, ThemeDefinition> = {
  "rkspace-saas": {
    key: "rkspace-saas",
    label: "RKSpace SaaS (Midnight, Electric Blue & Indigo)",
    description:
      "Identidade tecnológica corporativa com Sora + Inter, Midnight (#11182E), Electric Blue (#2563EB), Indigo (#6657E8) e Cyan (#22C6D8).",
    defaultLightLogo: "/brand/rkspace-logo.svg",
    defaultDarkLogo: "/brand/rkspace-logo-dark.svg",
  },
  "industrial-default": {
    key: "industrial-default",
    label: "Industrial Default (Grafite & Laranja)",
    description: "Tema industrial clássico com tipografia condensada, grafite e laranja.",
    defaultLightLogo: "/images/moinho/logo-moinho.webp",
    defaultDarkLogo: "/images/moinho/logo-moinho.webp",
  },
  "aqua-clean": {
    key: "aqua-clean",
    label: "Aqua Clean (Azul Marinho & Água)",
    description:
      "Tema limpo em branco, azul-marinho e azul-água com foco em atendimento e orçamento.",
    defaultLightLogo: "/images/jcbebedouros/logo-jc-bebedouros-claro.svg",
    defaultDarkLogo: "/images/jcbebedouros/logo-jc-bebedouros-escuro.svg",
  },
};

export function normalizeThemeKey(raw?: string | null): ThemeKey {
  if (raw && (THEME_KEYS as readonly string[]).includes(raw)) {
    return raw as ThemeKey;
  }
  return "industrial-default";
}

export function resolveTenantDefaultLogos(
  themeKey: ThemeKey,
  tenantSlug?: string | null,
): { light: string | null; dark: string | null } {
  if (themeKey === "aqua-clean") {
    return {
      light: "/images/jcbebedouros/logo-jc-bebedouros-claro.svg",
      dark: "/images/jcbebedouros/logo-jc-bebedouros-escuro.svg",
    };
  }

  if (themeKey === "rkspace-saas") {
    return {
      light: "/brand/rkspace-logo.svg",
      dark: "/brand/rkspace-logo-dark.svg",
    };
  }

  if (tenantSlug === "moinhomaquinas") {
    return {
      light: "/images/moinho/logo-moinho.webp",
      dark: "/images/moinho/logo-moinho.webp",
    };
  }

  return { light: null, dark: null };
}

export function resolveProductFallbackImageUrl(
  slug: string,
  themeKey: ThemeKey,
  tenantSlug?: string | null,
): string {
  const normalizedSlug = slug.toLowerCase();
  if (themeKey === "aqua-clean" || tenantSlug === "jcbebedouros") {
    if (normalizedSlug.includes("escolar") || normalizedSlug.includes("escola")) {
      return "/images/jcbebedouros/segmento-escolas.jpg";
    }
    if (normalizedSlug.includes("igreja")) {
      return "/images/jcbebedouros/segmento-igrejas.jpg";
    }
    if (normalizedSlug.includes("empresa")) {
      return "/images/jcbebedouros/segmento-empresas.jpg";
    }
    if (normalizedSlug.includes("residenc")) {
      return "/images/jcbebedouros/segmento-residencias.jpg";
    }
    return "/images/jcbebedouros/bebedouro-inox-hero.jpg";
  }

  if (normalizedSlug.includes("misturador")) return "/images/moinho/misturador-mh1000.jpg";
  if (normalizedSlug.includes("rosca")) return "/images/moinho/linha-integrada.jpg";
  if (normalizedSlug.includes("silo")) return "/images/moinho/silos-fabrica.jpg";
  if (normalizedSlug.includes("unidade") || normalizedSlug.includes("linha")) {
    return "/images/moinho/linha-integrada.jpg";
  }
  return "/images/moinho/moinho-mm500.jpg";
}
