import type { AIProviderName } from "@/modules/ai/metadata";
import {
  aiGenerationOutputSchema,
  type AIGenerationInput,
  type AIGenerationOutput,
} from "@/modules/ai/prompts";

export interface ProviderGenerateRequest {
  tenantName: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  apiKey: string | null;
  timeoutMs: number;
  input: AIGenerationInput;
}

export interface ProviderGenerateResponse {
  output: AIGenerationOutput;
  promptTokens: number;
  completionTokens: number;
}

export interface AIProviderAdapter {
  readonly name: AIProviderName;
  generateStructured(request: ProviderGenerateRequest): Promise<ProviderGenerateResponse>;
}

/**
 * Deterministic local editorial drafter used when no external paid AI key is configured.
 * Strictly builds drafts from confirmed facts and highlights missing information.
 */
class EditorialAssistAdapter implements AIProviderAdapter {
  readonly name = "editorial_assist" as const;

  async generateStructured(request: ProviderGenerateRequest): Promise<ProviderGenerateResponse> {
    const { input, tenantName } = request;
    const warnings: string[] = [];
    if (input.confirmedFacts.length === 0) {
      warnings.push(
        "Nenhum fato técnico confirmado foi informado; revise e preencha os dados reais antes de publicar.",
      );
    }

    const factsBlock =
      input.confirmedFacts.length > 0
        ? input.confirmedFacts.map((f) => `- ${f}`).join("\n")
        : "- [PENDENTE DE CONFIRMAÇÃO: inserir especificações e aplicações reais]";

    let output: AIGenerationOutput;

    switch (input.taskType) {
      case "seo_metadata":
        output = {
          seoTitle: `${input.topic} | ${tenantName}`.slice(0, 120),
          seoDescription:
            input.confirmedFacts.length > 0
              ? `${input.topic}: ${input.confirmedFacts[0]}`.slice(0, 220)
              : `${input.topic} — informações técnicas oficiais da ${tenantName} (pendente de revisão).`,
          warnings,
        };
        break;
      case "faq_suggestions":
        output = {
          suggestedTitle: `Perguntas frequentes sobre ${input.topic}`,
          faqItems: [
            {
              question: `Quais são as aplicações indicadas para ${input.topic}?`,
              answer:
                input.confirmedFacts[0] ??
                "[PENDENTE DE CONFIRMAÇÃO: informar aplicações comprovadas pela engenharia]",
            },
          ],
          warnings,
        };
        break;
      case "alt_text":
        output = {
          suggestedTitle: `${input.topic} — imagem ilustrativa (${tenantName})`,
          warnings: [
            ...warnings,
            "Confirme se o texto alternativo descreve fielmente o equipamento visível na fotografia.",
          ],
        };
        break;
      default:
        output = {
          suggestedTitle: input.topic,
          suggestedSubtitle: `Rascunho editorial em tom ${input.tone} para ${tenantName}`,
          suggestedBody: [
            input.originalText
              ? `Base original informada:\n${input.originalText}\n`
              : `Rascunho estruturado sobre: ${input.topic}.`,
            "Fatos confirmados considerados:",
            factsBlock,
          ].join("\n"),
          warnings,
        };
        break;
    }

    const validated = aiGenerationOutputSchema.parse(output);
    return {
      output: validated,
      promptTokens: Math.ceil(request.userPrompt.length / 4),
      completionTokens: Math.ceil(JSON.stringify(validated).length / 4),
    };
  }
}

/**
 * OpenAI-compatible HTTP adapter with timeout, single 5xx retry, and Zod output parsing.
 */
class OpenAICompatibleAdapter implements AIProviderAdapter {
  readonly name = "openai_compatible" as const;

  async generateStructured(request: ProviderGenerateRequest): Promise<ProviderGenerateResponse> {
    if (!request.apiKey) {
      throw new Error("Chave de API do provedor de IA não configurada para o tenant.");
    }

    const endpoint =
      process.env.OPENAI_COMPATIBLE_BASE_URL?.replace(/\/+$/, "") || "https://api.openai.com/v1";

    let lastError: Error | null = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const response = await fetch(`${endpoint}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${request.apiKey}`,
          },
          body: JSON.stringify({
            model: request.model,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: request.systemPrompt },
              { role: "user", content: request.userPrompt },
            ],
            temperature: 0.3,
          }),
          signal: AbortSignal.timeout(request.timeoutMs),
        });

        if (response.status >= 500 && attempt === 0) {
          continue;
        }

        if (!response.ok) {
          throw new Error(`Provedor de IA retornou status ${response.status}.`);
        }

        const payload = (await response.json()) as {
          choices?: { message?: { content?: string } }[];
          usage?: { prompt_tokens?: number; completion_tokens?: number };
        };

        const rawContent = payload.choices?.[0]?.message?.content;
        if (!rawContent) {
          throw new Error("Resposta vazia do provedor de IA.");
        }

        const parsedJson = JSON.parse(rawContent) as unknown;
        const output = aiGenerationOutputSchema.parse(parsedJson);

        return {
          output,
          promptTokens: payload.usage?.prompt_tokens ?? 0,
          completionTokens: payload.usage?.completion_tokens ?? 0,
        };
      } catch (error) {
        lastError =
          error instanceof Error ? error : new Error("Falha ao consultar provedor de IA.");
        if (attempt === 1) {
          break;
        }
      }
    }

    throw lastError ?? new Error("Falha ao consultar provedor de IA.");
  }
}

const ADAPTERS: Record<AIProviderName, AIProviderAdapter> = {
  editorial_assist: new EditorialAssistAdapter(),
  openai_compatible: new OpenAICompatibleAdapter(),
};

export function getAIProviderAdapter(provider: string): AIProviderAdapter {
  if (provider === "openai_compatible") {
    return ADAPTERS.openai_compatible;
  }
  return ADAPTERS.editorial_assist;
}
