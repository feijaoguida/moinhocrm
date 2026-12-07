import { z } from "zod";
import { AppDomainError } from "@/lib/http/route-errors";
import { isSafeHref, sanitizeRichHtml } from "@/lib/security/sanitize";

const safeHrefSchema = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine((val) => isSafeHref(val), "URL de link inválida ou não permitida.");

const httpsUrlSchema = z
  .string()
  .trim()
  .url()
  .max(500)
  .refine((val) => val.startsWith("https://"), "A URL deve utilizar HTTPS.");

const ctaLinkSchema = z.object({
  label: z.string().trim().min(1).max(80),
  href: safeHrefSchema,
});

export const SECTION_TYPES = [
  "hero",
  "rich_text",
  "image_text",
  "features_grid",
  "products_grid",
  "categories_grid",
  "process_steps",
  "gallery",
  "video",
  "metrics",
  "cta",
  "faq",
  "client_logos",
  "project_cases",
  "articles_grid",
  "segments_showcase",
  "quote_form",
] as const;

export type SectionType = (typeof SECTION_TYPES)[number];

export const heroDataSchema = z.object({
  sectionId: z.string().trim().max(80).optional(),
  eyebrow: z.string().trim().max(80).optional(),
  headline: z.string().trim().min(1).max(180),
  subheadline: z.string().trim().max(400).optional(),
  primaryCta: ctaLinkSchema.optional(),
  secondaryCta: ctaLinkSchema.optional(),
  imageUrl: safeHrefSchema.optional(),
  imageAlt: z.string().trim().max(200).optional(),
});

export const richTextDataSchema = z.object({
  heading: z.string().trim().max(160).optional(),
  bodyHtml: z
    .string()
    .min(1)
    .max(50_000)
    .transform((html) => sanitizeRichHtml(html))
    .refine((html) => html.length > 0, "Conteúdo HTML vazio após sanitização."),
});

export const imageTextDataSchema = z.object({
  sectionId: z.string().trim().max(80).optional(),
  eyebrow: z.string().trim().max(80).optional(),
  heading: z.string().trim().min(1).max(160),
  body: z.string().trim().min(1).max(3000),
  imageUrl: safeHrefSchema.optional(),
  imageAlt: z.string().trim().max(200).optional(),
  imagePosition: z.enum(["left", "right"]).default("right"),
  cta: ctaLinkSchema.optional(),
});

export const featuresGridDataSchema = z.object({
  sectionId: z.string().trim().max(80).optional(),
  eyebrow: z.string().trim().max(80).optional(),
  heading: z.string().trim().min(1).max(160),
  subheading: z.string().trim().max(300).optional(),
  items: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(120),
        description: z.string().trim().min(1).max(400),
        icon: z.string().trim().max(40).optional(),
      }),
    )
    .min(1)
    .max(12),
});

export const productsGridDataSchema = z.object({
  sectionId: z.string().trim().max(80).optional(),
  breadcrumbLabel: z.string().trim().max(80).optional(),
  heading: z.string().trim().min(1).max(160),
  subheading: z.string().trim().max(300).optional(),
  categorySlug: z.string().trim().max(120).optional(),
  maxItems: z.number().int().min(1).max(12).default(6),
  cta: ctaLinkSchema.optional(),
  searchPlaceholder: z.string().trim().max(120).optional(),
  emptyTitle: z.string().trim().max(160).optional(),
  emptyDescription: z.string().trim().max(300).optional(),
  specNote: z.string().trim().max(200).optional(),
});

export const categoriesGridDataSchema = z.object({
  heading: z.string().trim().min(1).max(160),
  subheading: z.string().trim().max(300).optional(),
  maxItems: z.number().int().min(1).max(12).default(6),
});

export const processStepsDataSchema = z.object({
  heading: z.string().trim().min(1).max(160),
  steps: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(120),
        description: z.string().trim().min(1).max(400),
      }),
    )
    .min(1)
    .max(10),
});

export const galleryDataSchema = z.object({
  heading: z.string().trim().min(1).max(160),
  items: z
    .array(
      z.object({
        imageUrl: safeHrefSchema,
        alt: z.string().trim().min(1).max(200),
        caption: z.string().trim().max(200).optional(),
      }),
    )
    .min(1)
    .max(24),
});

export const videoDataSchema = z.object({
  heading: z.string().trim().min(1).max(160),
  description: z.string().trim().max(400).optional(),
  videoUrl: httpsUrlSchema,
  posterAlt: z.string().trim().max(200).optional(),
});

export const metricsDataSchema = z.object({
  heading: z.string().trim().min(1).max(160),
  showHeading: z.boolean().default(true),
  items: z
    .array(
      z.object({
        value: z.string().trim().min(1).max(80),
        label: z.string().trim().min(1).max(120),
        note: z.string().trim().max(160).optional(),
        icon: z.string().trim().max(40).optional(),
      }),
    )
    .min(1)
    .max(8),
});

export const ctaDataSchema = z.object({
  heading: z.string().trim().min(1).max(160),
  description: z.string().trim().max(400).optional(),
  primaryCta: ctaLinkSchema,
  secondaryCta: ctaLinkSchema.optional(),
});

export const faqDataSchema = z.object({
  sectionId: z.string().trim().max(80).optional(),
  heading: z.string().trim().min(1).max(160),
  subheading: z.string().trim().max(300).optional(),
  items: z
    .array(
      z.object({
        question: z.string().trim().min(1).max(240),
        answer: z.string().trim().min(1).max(1500),
      }),
    )
    .min(1)
    .max(20),
});

export const clientLogosDataSchema = z.object({
  heading: z.string().trim().min(1).max(160),
  items: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(120),
        logoUrl: safeHrefSchema,
      }),
    )
    .max(24),
});

export const projectCasesDataSchema = z.object({
  heading: z.string().trim().min(1).max(160),
  subheading: z.string().trim().max(300).optional(),
  maxItems: z.number().int().min(1).max(12).default(4),
});

export const articlesGridDataSchema = z.object({
  heading: z.string().trim().min(1).max(160),
  subheading: z.string().trim().max(300).optional(),
  maxItems: z.number().int().min(1).max(12).default(3),
  cta: ctaLinkSchema.optional(),
});

export const segmentsShowcaseDataSchema = z.object({
  sectionId: z.string().trim().max(80).optional(),
  breadcrumbLabel: z.string().trim().max(80).optional(),
  heading: z.string().trim().min(1).max(160),
  subheading: z.string().trim().max(400).optional(),
  items: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(60),
        label: z.string().trim().min(1).max(80),
        badge: z.string().trim().max(80).optional(),
        title: z.string().trim().min(1).max(160),
        summary: z.string().trim().min(1).max(400),
        description: z.string().trim().max(1000).optional(),
        imageUrl: safeHrefSchema.optional(),
        imageAlt: z.string().trim().max(200).optional(),
        icon: z.string().trim().max(40).optional(),
        ctaLabel: z.string().trim().max(80).optional(),
        segmentValue: z.string().trim().max(80).optional(),
        highlights: z
          .array(
            z.object({
              title: z.string().trim().min(1).max(120),
              description: z.string().trim().min(1).max(300),
            }),
          )
          .max(6)
          .optional(),
      }),
    )
    .min(1)
    .max(8),
});

export const quoteFormDataSchema = z.object({
  sectionId: z.string().trim().max(80).optional(),
  heading: z.string().trim().min(1).max(160),
  description: z.string().trim().max(400).optional(),
  calloutTitle: z.string().trim().max(120).optional(),
  calloutDescription: z.string().trim().max(300).optional(),
  whatsappLabel: z.string().trim().max(80).optional(),
  submitLabel: z.string().trim().max(80).optional(),
  source: z.string().trim().max(64).optional(),
  channels: z
    .object({
      locationLabel: z.string().trim().max(80).optional(),
      locationText: z.string().trim().max(240).optional(),
      phoneLabel: z.string().trim().max(80).optional(),
      phoneText: z.string().trim().max(240).optional(),
      emailLabel: z.string().trim().max(80).optional(),
      emailText: z.string().trim().max(240).optional(),
    })
    .optional(),
});

export interface SectionCatalogEntry<T = unknown> {
  type: SectionType;
  label: string;
  schemaVersion: number;
  variants: readonly string[];
  schema: z.ZodType<T>;
  defaultData: T;
}

export const SECTION_CATALOG: Record<SectionType, SectionCatalogEntry<unknown>> = {
  hero: {
    type: "hero",
    label: "Hero Principal",
    schemaVersion: 1,
    variants: ["default", "centered", "split"],
    schema: heroDataSchema,
    defaultData: {
      eyebrow: "Conteúdo pendente",
      headline: "Título principal da página (pendente de revisão)",
      subheadline: "Subtítulo institucional pendente de preenchimento.",
      primaryCta: { label: "Solicitar orçamento", href: "/contato" },
    },
  },
  rich_text: {
    type: "rich_text",
    label: "Texto Rico",
    schemaVersion: 1,
    variants: ["default", "narrow"],
    schema: richTextDataSchema,
    defaultData: {
      heading: "Seção editorial",
      bodyHtml: "<p>Conteúdo textual pendente de definição editorial.</p>",
    },
  },
  image_text: {
    type: "image_text",
    label: "Imagem + Texto",
    schemaVersion: 1,
    variants: ["default", "highlight"],
    schema: imageTextDataSchema,
    defaultData: {
      heading: "Bloco institucional",
      body: "Descrição institucional pendente de preenchimento com dados confirmados.",
      imagePosition: "right",
    },
  },
  features_grid: {
    type: "features_grid",
    label: "Grade de Diferenciais",
    schemaVersion: 1,
    variants: ["default", "compact"],
    schema: featuresGridDataSchema,
    defaultData: {
      heading: "Diferenciais",
      items: [
        {
          title: "Diferencial a definir",
          description: "Descrição técnica pendente de validação comercial.",
        },
      ],
    },
  },
  products_grid: {
    type: "products_grid",
    label: "Grade de Produtos",
    schemaVersion: 1,
    variants: ["default", "cards", "interactive_catalog"],
    schema: productsGridDataSchema,
    defaultData: {
      heading: "Equipamentos em destaque",
      maxItems: 6,
      cta: { label: "Ver catálogo", href: "/equipamentos" },
    },
  },
  categories_grid: {
    type: "categories_grid",
    label: "Grade de Categorias / Soluções",
    schemaVersion: 1,
    variants: ["default"],
    schema: categoriesGridDataSchema,
    defaultData: {
      heading: "Linhas e Soluções",
      maxItems: 6,
    },
  },
  process_steps: {
    type: "process_steps",
    label: "Etapas de Processo",
    schemaVersion: 1,
    variants: ["default", "timeline"],
    schema: processStepsDataSchema,
    defaultData: {
      heading: "Etapas do projeto",
      steps: [
        {
          title: "Etapa 1",
          description: "Descrição da etapa pendente de revisão.",
        },
      ],
    },
  },
  gallery: {
    type: "gallery",
    label: "Galeria de Imagens",
    schemaVersion: 1,
    variants: ["default", "masonry"],
    schema: galleryDataSchema,
    defaultData: {
      heading: "Galeria",
      items: [
        {
          imageUrl: "/next.svg",
          alt: "Imagem pendente de upload oficial",
          caption: "Legenda pendente",
        },
      ],
    },
  },
  video: {
    type: "video",
    label: "Vídeo",
    schemaVersion: 1,
    variants: ["default"],
    schema: videoDataSchema,
    defaultData: {
      heading: "Apresentação em vídeo",
      description: "Link de vídeo oficial pendente de definição.",
      videoUrl: "https://example.com/video-pendente",
    },
  },
  metrics: {
    type: "metrics",
    label: "Números / Indicadores",
    schemaVersion: 1,
    variants: ["default", "dark"],
    schema: metricsDataSchema,
    defaultData: {
      heading: "Indicadores",
      items: [{ value: "Pendente", label: "Indicador a confirmar com dados reais" }],
    },
  },
  cta: {
    type: "cta",
    label: "Chamada para Ação (CTA)",
    schemaVersion: 1,
    variants: ["default", "accent"],
    schema: ctaDataSchema,
    defaultData: {
      heading: "Fale com nossa equipe técnica",
      description: "Envie as necessidades da sua operação para atendimento consultivo.",
      primaryCta: { label: "Solicitar orçamento", href: "/contato" },
    },
  },
  faq: {
    type: "faq",
    label: "Perguntas Frequentes (FAQ)",
    schemaVersion: 1,
    variants: ["default"],
    schema: faqDataSchema,
    defaultData: {
      heading: "Perguntas frequentes",
      items: [
        {
          question: "Pergunta pendente de definição",
          answer: "Resposta técnica pendente de revisão editorial.",
        },
      ],
    },
  },
  client_logos: {
    type: "client_logos",
    label: "Logos / Clientes",
    schemaVersion: 1,
    variants: ["default"],
    schema: clientLogosDataSchema,
    defaultData: {
      heading: "Empresas atendidas",
      items: [],
    },
  },
  project_cases: {
    type: "project_cases",
    label: "Projetos / Cases",
    schemaVersion: 1,
    variants: ["default"],
    schema: projectCasesDataSchema,
    defaultData: {
      heading: "Projetos e aplicações",
      maxItems: 4,
    },
  },
  articles_grid: {
    type: "articles_grid",
    label: "Grade de Artigos Técnicos",
    schemaVersion: 1,
    variants: ["default"],
    schema: articlesGridDataSchema,
    defaultData: {
      heading: "Conteúdos técnicos",
      maxItems: 3,
      cta: { label: "Ver todos os artigos", href: "/conteudos" },
    },
  },
  segments_showcase: {
    type: "segments_showcase",
    label: "Segmentos Atendidos",
    schemaVersion: 1,
    variants: ["default", "grid", "tabs"],
    schema: segmentsShowcaseDataSchema,
    defaultData: {
      heading: "Segmentos atendidos",
      subheading: "Soluções pensadas para cada tipo de espaço.",
      items: [
        {
          key: "geral",
          label: "Geral",
          title: "Segmento pendente",
          summary: "Descrição pendente de revisão editorial.",
        },
      ],
    },
  },
  quote_form: {
    type: "quote_form",
    label: "Formulário de Orçamento",
    schemaVersion: 1,
    variants: ["default", "home", "contact"],
    schema: quoteFormDataSchema,
    defaultData: {
      sectionId: "orcamento",
      heading: "Solicite seu orçamento",
      description: "Preencha os dados para atendimento comercial e orientação técnica.",
      submitLabel: "Enviar solicitação de orçamento",
      source: "quote-section",
    },
  },
};

export function isRegisteredSectionType(type: string): type is SectionType {
  return Object.prototype.hasOwnProperty.call(SECTION_CATALOG, type);
}

/**
 * Validates section type, allowed variant, and structured JSON data against the code catalog.
 */
export function validateSectionInput(input: { type: string; variant?: string; data?: unknown }): {
  type: SectionType;
  schemaVersion: number;
  variant: string;
  data: Record<string, unknown>;
} {
  if (!isRegisteredSectionType(input.type)) {
    throw new AppDomainError(
      "INVALID_SECTION_TYPE",
      `Tipo de seção não registrado no catálogo: ${input.type}`,
      400,
    );
  }

  const entry = SECTION_CATALOG[input.type];
  const variant = input.variant?.trim() || "default";

  if (!entry.variants.includes(variant)) {
    throw new AppDomainError(
      "INVALID_SECTION_VARIANT",
      `Variante '${variant}' não permitida para seção '${entry.type}'.`,
      400,
    );
  }

  const rawData = input.data ?? entry.defaultData;
  const parsed = entry.schema.safeParse(rawData);
  if (!parsed.success) {
    throw new AppDomainError(
      "INVALID_SECTION_DATA",
      parsed.error.issues[0]?.message ?? `Dados inválidos para seção '${entry.type}'.`,
      400,
    );
  }

  return {
    type: entry.type,
    schemaVersion: entry.schemaVersion,
    variant,
    data: parsed.data as Record<string, unknown>,
  };
}
