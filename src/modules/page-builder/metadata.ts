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

export const SECTION_METADATA: Record<SectionType, { label: string; variants: readonly string[] }> =
  {
    hero: { label: "Hero Principal", variants: ["default", "centered", "split"] },
    rich_text: { label: "Texto Rico", variants: ["default", "narrow"] },
    image_text: { label: "Imagem + Texto", variants: ["default", "highlight"] },
    features_grid: { label: "Grade de Diferenciais", variants: ["default", "compact"] },
    products_grid: {
      label: "Grade de Produtos",
      variants: ["default", "cards", "interactive_catalog"],
    },
    categories_grid: { label: "Grade de Categorias / Soluções", variants: ["default"] },
    process_steps: { label: "Etapas de Processo", variants: ["default", "timeline"] },
    gallery: { label: "Galeria de Imagens", variants: ["default", "masonry"] },
    video: { label: "Vídeo", variants: ["default"] },
    metrics: { label: "Números / Indicadores", variants: ["default", "dark"] },
    cta: { label: "Chamada para Ação (CTA)", variants: ["default", "accent"] },
    faq: { label: "Perguntas Frequentes (FAQ)", variants: ["default"] },
    client_logos: { label: "Logos / Clientes", variants: ["default"] },
    project_cases: { label: "Projetos / Cases", variants: ["default"] },
    articles_grid: { label: "Grade de Artigos Técnicos", variants: ["default"] },
    segments_showcase: {
      label: "Segmentos Atendidos",
      variants: ["default", "grid", "tabs"],
    },
    quote_form: {
      label: "Formulário de Orçamento",
      variants: ["default", "home", "contact"],
    },
  };

export const PAGE_TEMPLATE_OPTIONS = [
  {
    key: "default",
    name: "Institucional Padrão",
    description: "Hero, texto rico e chamada para ação.",
  },
  {
    key: "industrial-landing",
    name: "Landing Industrial",
    description: "Hero, diferenciais, grade de produtos, etapas, FAQ e CTA.",
  },
  {
    key: "institutional",
    name: "Empresa & Engenharia",
    description: "Hero, imagem + texto, etapas e CTA consultivo.",
  },
  {
    key: "catalog-showcase",
    name: "Vitrine de Soluções",
    description: "Hero, categorias/soluções, grade de equipamentos e CTA.",
  },
] as const;
