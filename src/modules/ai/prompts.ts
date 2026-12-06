import { z } from "zod";
import { AI_TASK_TYPES } from "@/modules/ai/metadata";

export const AI_PROMPT_VERSION = "v1.0";

export const aiGenerationInputSchema = z.object({
  taskType: z.enum(AI_TASK_TYPES),
  topic: z.string().trim().min(2).max(200),
  targetAudience: z.string().trim().max(160).optional(),
  tone: z.string().trim().max(80).default("técnico, claro e consultivo"),
  keywords: z.array(z.string().trim().min(1).max(60)).max(10).default([]),
  confirmedFacts: z.array(z.string().trim().min(1).max(300)).max(20).default([]),
  originalText: z.string().trim().max(5000).optional(),
});

export type AIGenerationInput = z.infer<typeof aiGenerationInputSchema>;

export const aiGenerationOutputSchema = z.object({
  suggestedTitle: z.string().trim().max(200).optional(),
  suggestedSubtitle: z.string().trim().max(400).optional(),
  suggestedBody: z.string().trim().max(8000).optional(),
  seoTitle: z.string().trim().max(120).optional(),
  seoDescription: z.string().trim().max(240).optional(),
  faqItems: z
    .array(
      z.object({
        question: z.string().trim().max(240),
        answer: z.string().trim().max(1000),
      }),
    )
    .max(10)
    .optional(),
  warnings: z.array(z.string().trim().max(300)).default([]),
});

export type AIGenerationOutput = z.infer<typeof aiGenerationOutputSchema>;

/**
 * Builds versioned system and user prompts enforcing strict anti-hallucination guardrails.
 */
export function buildEditorialPrompts(tenantName: string, input: AIGenerationInput) {
  const systemPrompt = [
    "Você é um copiloto editorial para um CMS industrial.",
    "REGRAS OBRIGATÓRIAS:",
    "1. Responda exclusivamente em JSON válido seguindo o schema solicitado.",
    "2. Nunca invente potência, capacidade, dimensões, materiais, certificações, preços, estoque, garantia, clientes ou métricas.",
    "3. Se faltarem fatos confirmados, deixe marcador explícito [PENDENTE DE CONFIRMAÇÃO] e liste o motivo no array 'warnings'.",
    "4. Não reproduza textos de concorrentes e não gere conteúdo genérico enganoso.",
  ].join("\n");

  const userPrompt = JSON.stringify({
    promptVersion: AI_PROMPT_VERSION,
    tenantName,
    taskType: input.taskType,
    topic: input.topic,
    targetAudience: input.targetAudience ?? "Engenharia, compras e diretoria industrial",
    tone: input.tone,
    keywords: input.keywords,
    confirmedFacts: input.confirmedFacts,
    originalText: input.originalText ?? null,
    expectedJsonShape: {
      suggestedTitle: "string?",
      suggestedSubtitle: "string?",
      suggestedBody: "string?",
      seoTitle: "string?",
      seoDescription: "string?",
      faqItems: [{ question: "string", answer: "string" }],
      warnings: ["string"],
    },
  });

  return { systemPrompt, userPrompt };
}
