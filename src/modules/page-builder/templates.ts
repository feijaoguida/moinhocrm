import { SECTION_CATALOG, type SectionType } from "@/modules/page-builder/catalog";

export interface TemplateSectionPreset {
  type: SectionType;
  variant: string;
  data: Record<string, unknown>;
}

export interface PageTemplateDefinition {
  key: string;
  name: string;
  description: string;
  sections: readonly TemplateSectionPreset[];
}

export const PAGE_TEMPLATES: readonly PageTemplateDefinition[] = [
  {
    key: "default",
    name: "Institucional Padrão",
    description: "Hero, texto rico e chamada para ação.",
    sections: [
      {
        type: "hero",
        variant: "default",
        data: SECTION_CATALOG.hero.defaultData as Record<string, unknown>,
      },
      {
        type: "rich_text",
        variant: "default",
        data: SECTION_CATALOG.rich_text.defaultData as Record<string, unknown>,
      },
      {
        type: "cta",
        variant: "default",
        data: SECTION_CATALOG.cta.defaultData as Record<string, unknown>,
      },
    ],
  },
  {
    key: "industrial-landing",
    name: "Landing Industrial",
    description: "Hero, diferenciais, grade de produtos, etapas, FAQ e CTA.",
    sections: [
      {
        type: "hero",
        variant: "split",
        data: SECTION_CATALOG.hero.defaultData as Record<string, unknown>,
      },
      {
        type: "features_grid",
        variant: "default",
        data: SECTION_CATALOG.features_grid.defaultData as Record<string, unknown>,
      },
      {
        type: "products_grid",
        variant: "cards",
        data: SECTION_CATALOG.products_grid.defaultData as Record<string, unknown>,
      },
      {
        type: "process_steps",
        variant: "timeline",
        data: SECTION_CATALOG.process_steps.defaultData as Record<string, unknown>,
      },
      {
        type: "faq",
        variant: "default",
        data: SECTION_CATALOG.faq.defaultData as Record<string, unknown>,
      },
      {
        type: "cta",
        variant: "accent",
        data: SECTION_CATALOG.cta.defaultData as Record<string, unknown>,
      },
    ],
  },
  {
    key: "institutional",
    name: "Empresa & Engenharia",
    description: "Hero, imagem + texto, etapas e CTA consultivo.",
    sections: [
      {
        type: "hero",
        variant: "centered",
        data: SECTION_CATALOG.hero.defaultData as Record<string, unknown>,
      },
      {
        type: "image_text",
        variant: "default",
        data: SECTION_CATALOG.image_text.defaultData as Record<string, unknown>,
      },
      {
        type: "process_steps",
        variant: "default",
        data: SECTION_CATALOG.process_steps.defaultData as Record<string, unknown>,
      },
      {
        type: "cta",
        variant: "default",
        data: SECTION_CATALOG.cta.defaultData as Record<string, unknown>,
      },
    ],
  },
  {
    key: "catalog-showcase",
    name: "Vitrine de Soluções",
    description: "Hero, categorias/soluções, grade de equipamentos e CTA.",
    sections: [
      {
        type: "hero",
        variant: "default",
        data: SECTION_CATALOG.hero.defaultData as Record<string, unknown>,
      },
      {
        type: "categories_grid",
        variant: "default",
        data: SECTION_CATALOG.categories_grid.defaultData as Record<string, unknown>,
      },
      {
        type: "products_grid",
        variant: "default",
        data: SECTION_CATALOG.products_grid.defaultData as Record<string, unknown>,
      },
      {
        type: "cta",
        variant: "default",
        data: SECTION_CATALOG.cta.defaultData as Record<string, unknown>,
      },
    ],
  },
];

export function getPageTemplate(key: string): PageTemplateDefinition | null {
  return PAGE_TEMPLATES.find((tpl) => tpl.key === key) ?? null;
}
