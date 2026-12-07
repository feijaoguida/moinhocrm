import { ContentStatus } from "@prisma/client";
import { z } from "zod";
import { isSafeHref } from "@/lib/security/sanitize";
import { validateSectionInput } from "@/modules/page-builder/catalog";
import { THEME_KEYS } from "@/modules/themes/registry";
import { themeTokensSchema } from "@/modules/themes/tokens";

const safeMenuHrefSchema = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine((val) => isSafeHref(val), "URL de navegação inválida.");

const optionalNullableString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .optional()
    .transform((v) => (v === "" ? null : v));

const manifestSectionSchema = z.object({
  type: z.string().trim().min(1),
  variant: z.string().trim().min(1).default("default"),
  isVisible: z.boolean().default(true),
  data: z.record(z.string(), z.unknown()).default({}),
});

export const sitePackageManifestSchema = z.object({
  schemaVersion: z.literal("1.0"),
  tenant: z.object({
    name: z.string().trim().min(2, "Nome do tenant obrigatório.").max(120),
    slug: z
      .string()
      .trim()
      .min(2, "Slug do tenant obrigatório.")
      .max(80)
      .regex(/^[a-z0-9-]+$/, "Slug deve conter apenas letras minúsculas, números e hífens."),
    locale: z.string().trim().min(2).max(20).default("pt-BR"),
    timezone: z.string().trim().min(2).max(60).default("America/Sao_Paulo"),
    planKey: z.string().trim().min(2).max(40).default("starter"),
    allowCustomDomains: z.boolean().default(true),
    adminName: z.string().trim().min(2).max(120).optional(),
    adminEmail: z.string().trim().email("E-mail do administrador inválido.").max(160).optional(),
  }),
  theme: z
    .object({
      themeKey: z.enum(THEME_KEYS).default("industrial-default"),
      themeTokens: themeTokensSchema.nullable().optional(),
    })
    .default({ themeKey: "industrial-default" }),
  siteSettings: z.object({
    brandName: z.string().trim().min(2).max(120),
    tagline: optionalNullableString(240),
    contactEmail: z
      .string()
      .trim()
      .email("E-mail de contato inválido.")
      .max(160)
      .nullable()
      .optional(),
    contactPhone: optionalNullableString(40),
    whatsappNumber: optionalNullableString(40),
    address: optionalNullableString(240),
    logoPath: optionalNullableString(300),
    darkLogoPath: optionalNullableString(300),
    faviconPath: optionalNullableString(300),
    socialLinks: z.record(z.string(), z.string().max(400)).nullable().optional(),
  }),
  menus: z
    .object({
      header: z
        .array(
          z.object({
            label: z.string().trim().min(1).max(80),
            href: safeMenuHrefSchema,
            openInNewTab: z.boolean().default(false),
          }),
        )
        .max(25)
        .default([]),
      footer: z
        .array(
          z.object({
            label: z.string().trim().min(1).max(80),
            href: safeMenuHrefSchema,
            openInNewTab: z.boolean().default(false),
          }),
        )
        .max(25)
        .default([]),
    })
    .default({ header: [], footer: [] }),
  categories: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(120),
        slug: z.string().trim().min(2).max(100),
        description: optionalNullableString(500),
        position: z.number().int().min(0).default(0),
      }),
    )
    .max(50)
    .default([]),
  products: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(160),
        slug: z.string().trim().min(2).max(160),
        categorySlug: optionalNullableString(100),
        summary: optionalNullableString(500),
        descriptionHtml: optionalNullableString(20_000),
        application: optionalNullableString(1000),
        highlights: z.array(z.string().trim().min(1).max(200)).max(20).optional(),
        specifications: z
          .array(
            z.object({
              label: z.string().trim().min(1).max(100),
              value: z.string().trim().min(1).max(200),
              unit: z.string().trim().max(40).optional(),
            }),
          )
          .max(40)
          .optional(),
        imagePaths: z.array(z.string().trim().min(1).max(300)).max(12).default([]),
        status: z.nativeEnum(ContentStatus).default(ContentStatus.PUBLISHED),
      }),
    )
    .max(200)
    .default([]),
  pages: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(160),
        slug: z.string().trim().min(1).max(160),
        summary: optionalNullableString(500),
        templateKey: z.string().trim().min(1).max(64).default("default"),
        status: z.nativeEnum(ContentStatus).default(ContentStatus.PUBLISHED),
        seoTitle: optionalNullableString(160),
        seoDescription: optionalNullableString(320),
        sections: z.array(manifestSectionSchema).min(1).max(40),
      }),
    )
    .min(1, "Informe ao menos uma página em pages[].")
    .max(60),
  articles: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(180),
        slug: z.string().trim().min(2).max(160),
        excerpt: optionalNullableString(500),
        bodyHtml: z.string().trim().min(1).max(50_000),
        coverImagePath: optionalNullableString(300),
        status: z.nativeEnum(ContentStatus).default(ContentStatus.PUBLISHED),
      }),
    )
    .max(100)
    .default([]),
  projectCases: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(180),
        slug: z.string().trim().min(2).max(160),
        clientSector: optionalNullableString(160),
        summary: optionalNullableString(500),
        bodyHtml: optionalNullableString(50_000),
        coverImagePath: optionalNullableString(300),
        status: z.nativeEnum(ContentStatus).default(ContentStatus.PUBLISHED),
      }),
    )
    .max(100)
    .default([]),
  redirects: z
    .array(
      z.object({
        fromPath: z.string().trim().min(1).max(300),
        toPath: z.string().trim().min(1).max(500),
        statusCode: z
          .number()
          .int()
          .refine((c) => c === 301 || c === 302)
          .default(301),
      }),
    )
    .max(200)
    .default([]),
});

export type SitePackageManifest = z.infer<typeof sitePackageManifestSchema>;

function replacePendingAssetRefsForValidation(value: unknown, zipKeys?: Set<string>): unknown {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (
      trimmed.startsWith("assets/") ||
      trimmed.startsWith("images/") ||
      (zipKeys && zipKeys.has(trimmed))
    ) {
      return "/api/media/__pending__";
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => replacePendingAssetRefsForValidation(item, zipKeys));
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = replacePendingAssetRefsForValidation(v, zipKeys);
    }
    return out;
  }
  return value;
}

/**
 * Validates every page section inside a parsed manifest against SECTION_CATALOG.
 */
export function validateManifestSections(
  manifest: SitePackageManifest,
  zipKeys?: Set<string>,
): string[] {
  const errors: string[] = [];
  for (const page of manifest.pages) {
    page.sections.forEach((sec, idx) => {
      try {
        validateSectionInput({
          type: sec.type,
          variant: sec.variant,
          data: replacePendingAssetRefsForValidation(sec.data, zipKeys),
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Seção inválida.";
        errors.push(`Página "${page.slug}" seção #${idx + 1} (${sec.type}): ${msg}`);
      }
    });
  }
  return errors;
}

export const SITE_PACKAGE_TEMPLATE: SitePackageManifest = {
  schemaVersion: "1.0",
  tenant: {
    name: "Empresa Modelo Industrial",
    slug: "empresa-modelo",
    locale: "pt-BR",
    timezone: "America/Sao_Paulo",
    planKey: "starter",
    allowCustomDomains: true,
  },
  theme: {
    themeKey: "aqua-clean",
    themeTokens: {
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
  },
  siteSettings: {
    brandName: "Empresa Modelo",
    tagline: "Soluções técnicas e equipamentos B2B sob consulta.",
    contactEmail: null,
    contactPhone: null,
    whatsappNumber: null,
    address: "Cidade, UF — Atendimento nacional",
    logoPath: "assets/img/logo-claro.png",
    darkLogoPath: null,
    faviconPath: "assets/img/favicon.png",
    socialLinks: null,
  },
  menus: {
    header: [
      { label: "Início", href: "/", openInNewTab: false },
      { label: "Produtos", href: "/produtos", openInNewTab: false },
      { label: "Sobre e Contato", href: "/sobre-contato", openInNewTab: false },
      { label: "Orçamento", href: "/#orcamento", openInNewTab: false },
    ],
    footer: [
      { label: "Produtos", href: "/produtos", openInNewTab: false },
      { label: "Sobre e Contato", href: "/sobre-contato", openInNewTab: false },
    ],
  },
  categories: [
    {
      name: "Linha Industrial",
      slug: "linha-industrial",
      description: "Equipamentos industriais de alta durabilidade.",
      position: 0,
    },
  ],
  products: [
    {
      name: "Equipamento Modelo X",
      slug: "equipamento-modelo-x",
      categorySlug: "linha-industrial",
      summary: "Equipamento projetado para operação contínua em ambientes industriais.",
      descriptionHtml: "<p>Ficha técnica e dimensionamento sob consulta.</p>",
      application: "Indústrias, fábricas e centros logísticos.",
      highlights: ["Baixa manutenção", "Construção robusta"],
      specifications: [{ label: "Aplicação", value: "Sob consulta", unit: "" }],
      imagePaths: ["assets/img/hero.jpg"],
      status: ContentStatus.PUBLISHED,
    },
  ],
  pages: [
    {
      title: "Página Inicial",
      slug: "home",
      summary: "Página inicial institucional e catálogo sob consulta.",
      templateKey: "industrial-landing",
      status: ContentStatus.PUBLISHED,
      seoTitle: "Empresa Modelo — Soluções Técnicas B2B",
      seoDescription: "Equipamentos industriais e atendimento consultivo sob medida.",
      sections: [
        {
          type: "hero",
          variant: "split",
          isVisible: true,
          data: {
            sectionId: "inicio",
            eyebrow: "Atendimento Nacional",
            headline: "Equipamentos industriais de alta confiabilidade para sua operação.",
            subheadline: "Especificação técnica sob medida e suporte consultivo direto.",
            imageUrl: "assets/img/hero.jpg",
            imageAlt: "Equipamento industrial em operação",
            primaryCta: { label: "Solicitar orçamento", href: "/#orcamento" },
            secondaryCta: { label: "Conhecer catálogo", href: "/produtos" },
          },
        },
        {
          type: "products_grid",
          variant: "interactive_catalog",
          isVisible: true,
          data: {
            sectionId: "produtos",
            heading: "Catálogo Técnico",
            subheading: "Explore nossos modelos e solicite proposta técnica.",
            maxItems: 12,
          },
        },
        {
          type: "quote_form",
          variant: "home",
          isVisible: true,
          data: {
            sectionId: "orcamento",
            heading: "Solicite um orçamento técnico",
            description: "Nossa equipe retorna com dimensionamento e prazo.",
            submitLabel: "Enviar solicitação",
            source: "home-quote",
          },
        },
      ],
    },
  ],
  articles: [],
  projectCases: [],
  redirects: [],
};
