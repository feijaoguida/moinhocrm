export const AI_TASK_TYPES = [
  "hero_copy",
  "institutional_rewrite",
  "product_description",
  "seo_metadata",
  "article_outline",
  "faq_suggestions",
  "alt_text",
  "cta_microcopy",
] as const;

export type AITaskType = (typeof AI_TASK_TYPES)[number];

export const AI_TASK_LABELS: Record<AITaskType, string> = {
  hero_copy: "Headline e subtítulo de Hero",
  institutional_rewrite: "Reescrita de texto institucional",
  product_description: "Descrição de equipamento (fatos confirmados)",
  seo_metadata: "Title SEO e Meta Description",
  article_outline: "Estrutura de artigo técnico",
  faq_suggestions: "Perguntas frequentes (FAQ)",
  alt_text: "Texto alternativo (alt text)",
  cta_microcopy: "CTA e microcopy",
};

export const AI_PROVIDERS = ["editorial_assist", "openai_compatible"] as const;
export type AIProviderName = (typeof AI_PROVIDERS)[number];
