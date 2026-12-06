import { AIGenerationStatus, type Prisma } from "@prisma/client";
import { z } from "zod";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { decryptSecret, encryptSecret } from "@/lib/security/crypto";
import { AI_PROVIDERS } from "@/modules/ai/metadata";
import {
  AI_PROMPT_VERSION,
  aiGenerationInputSchema,
  buildEditorialPrompts,
} from "@/modules/ai/prompts";
import { getAIProviderAdapter } from "@/modules/ai/providers";
import { recordAuditLog } from "@/modules/audit/service";
import type { AuthContext } from "@/modules/auth/types";

export const updateAIConfigSchema = z.object({
  provider: z.enum(AI_PROVIDERS).default("editorial_assist"),
  model: z.string().trim().min(1).max(100).default("editorial-v1"),
  monthlyTokenQuota: z.number().int().min(1000).max(50_000_000).default(250_000),
  isEnabled: z.boolean().default(true),
  apiKey: z.string().trim().max(500).nullable().optional(),
});

export const reviewAIGenerationSchema = z.object({
  decision: z.enum(["ACCEPTED", "DISCARDED"]),
});

function startOfCurrentMonthUtc(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
}

async function getMonthlyTokenUsage(tenantId: string): Promise<number> {
  const agg = await prisma.aIGeneration.aggregate({
    where: {
      tenantId,
      createdAt: { gte: startOfCurrentMonthUtc() },
    },
    _sum: {
      promptTokens: true,
      completionTokens: true,
    },
  });

  return (agg._sum.promptTokens ?? 0) + (agg._sum.completionTokens ?? 0);
}

/**
 * Returns safe AI provider configuration for a tenant without ever exposing the encrypted or raw API key.
 */
export async function getTenantAIConfig(tenantId: string) {
  const [config, monthlyTokensUsed] = await Promise.all([
    prisma.aIProviderConfig.findUnique({
      where: { tenantId },
      select: {
        provider: true,
        model: true,
        encryptedApiKey: true,
        monthlyTokenQuota: true,
        isEnabled: true,
      },
    }),
    getMonthlyTokenUsage(tenantId),
  ]);

  if (!config) {
    return {
      provider: "editorial_assist",
      model: "editorial-v1",
      monthlyTokenQuota: 250_000,
      isEnabled: true,
      hasApiKey: false,
      monthlyTokensUsed,
    };
  }

  return {
    provider: config.provider,
    model: config.model,
    monthlyTokenQuota: config.monthlyTokenQuota,
    isEnabled: config.isEnabled,
    hasApiKey: Boolean(config.encryptedApiKey),
    monthlyTokensUsed,
  };
}

/**
 * Updates tenant AI settings and encrypts optional API key using AES-256-GCM.
 */
export async function updateTenantAIConfig(
  ctx: AuthContext,
  rawInput: z.input<typeof updateAIConfigSchema>,
  ipAddress?: string | null,
) {
  const parsed = updateAIConfigSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Configuração de IA inválida.",
      400,
    );
  }

  const data = parsed.data;
  const existing = await prisma.aIProviderConfig.findUnique({
    where: { tenantId: ctx.tenantId },
    select: { encryptedApiKey: true },
  });

  let nextEncryptedKey = existing?.encryptedApiKey ?? null;
  if (data.apiKey !== undefined) {
    if (data.apiKey === null || data.apiKey === "") {
      nextEncryptedKey = null;
    } else {
      nextEncryptedKey = encryptSecret(data.apiKey);
    }
  }

  const saved = await prisma.aIProviderConfig.upsert({
    where: { tenantId: ctx.tenantId },
    update: {
      provider: data.provider,
      model: data.model,
      monthlyTokenQuota: data.monthlyTokenQuota,
      isEnabled: data.isEnabled,
      encryptedApiKey: nextEncryptedKey,
    },
    create: {
      tenantId: ctx.tenantId,
      provider: data.provider,
      model: data.model,
      monthlyTokenQuota: data.monthlyTokenQuota,
      isEnabled: data.isEnabled,
      encryptedApiKey: nextEncryptedKey,
    },
    select: {
      provider: true,
      model: true,
      monthlyTokenQuota: true,
      isEnabled: true,
      encryptedApiKey: true,
    },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "ai.config_update",
    resource: "ai_provider_config",
    resourceId: ctx.tenantId,
    ipAddress: ipAddress ?? null,
    metadata: {
      provider: saved.provider,
      model: saved.model,
      isEnabled: saved.isEnabled,
      hasApiKey: Boolean(saved.encryptedApiKey),
    },
  });

  return {
    provider: saved.provider,
    model: saved.model,
    monthlyTokenQuota: saved.monthlyTokenQuota,
    isEnabled: saved.isEnabled,
    hasApiKey: Boolean(saved.encryptedApiKey),
  };
}

/**
 * Generates a structured editorial draft as PENDING_REVIEW, enforcing quota and guardrails.
 * Never opens a DB transaction around external provider calls and never auto-publishes.
 */
export async function generateEditorialDraft(
  ctx: AuthContext,
  rawInput: z.input<typeof aiGenerationInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = aiGenerationInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Entrada inválida para geração de IA.",
      400,
    );
  }

  const [rawConfig, monthlyTokensUsed] = await Promise.all([
    prisma.aIProviderConfig.findUnique({
      where: { tenantId: ctx.tenantId },
      select: {
        provider: true,
        model: true,
        encryptedApiKey: true,
        monthlyTokenQuota: true,
        isEnabled: true,
      },
    }),
    getMonthlyTokenUsage(ctx.tenantId),
  ]);

  const provider = rawConfig?.provider ?? "editorial_assist";
  const model = rawConfig?.model ?? "editorial-v1";
  const monthlyTokenQuota = rawConfig?.monthlyTokenQuota ?? 250_000;
  const isEnabled = rawConfig?.isEnabled ?? true;

  if (!isEnabled) {
    throw new AppDomainError(
      "AI_DISABLED",
      "O assistente de IA está desativado neste tenant.",
      403,
    );
  }

  if (monthlyTokensUsed >= monthlyTokenQuota) {
    throw new AppDomainError(
      "AI_QUOTA_EXCEEDED",
      "Cota mensal de tokens de IA atingida para este tenant.",
      429,
    );
  }

  const decryptedApiKey = rawConfig?.encryptedApiKey
    ? decryptSecret(rawConfig.encryptedApiKey)
    : null;

  const prompts = buildEditorialPrompts(ctx.tenantName, parsed.data);
  const adapter = getAIProviderAdapter(provider);

  const response = await adapter.generateStructured({
    tenantName: ctx.tenantName,
    model,
    systemPrompt: prompts.systemPrompt,
    userPrompt: prompts.userPrompt,
    apiKey: decryptedApiKey,
    timeoutMs: 15_000,
    input: parsed.data,
  });

  const warnings = [...response.output.warnings];
  if (
    parsed.data.confirmedFacts.length === 0 &&
    !warnings.some((w) => w.toLowerCase().includes("fato"))
  ) {
    warnings.push("Nenhum fato confirmado foi fornecido; revise cuidadosamente antes de usar.");
  }

  const generation = await prisma.aIGeneration.create({
    data: {
      tenantId: ctx.tenantId,
      actorUserId: ctx.userId,
      taskType: parsed.data.taskType,
      promptVersion: AI_PROMPT_VERSION,
      provider: adapter.name,
      model,
      inputContext: parsed.data as Prisma.InputJsonValue,
      outputData: response.output as Prisma.InputJsonValue,
      warnings: warnings as Prisma.InputJsonValue,
      status: AIGenerationStatus.PENDING_REVIEW,
      promptTokens: response.promptTokens,
      completionTokens: response.completionTokens,
    },
    select: {
      id: true,
      taskType: true,
      promptVersion: true,
      provider: true,
      model: true,
      inputContext: true,
      outputData: true,
      warnings: true,
      status: true,
      promptTokens: true,
      completionTokens: true,
      createdAt: true,
    },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "ai.generate",
    resource: "ai_generation",
    resourceId: generation.id,
    ipAddress: ipAddress ?? null,
    metadata: {
      taskType: generation.taskType,
      provider: generation.provider,
      model: generation.model,
      promptTokens: generation.promptTokens,
      completionTokens: generation.completionTokens,
    },
  });

  return generation;
}

export async function listAIGenerations(tenantId: string, limit = 30) {
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  return prisma.aIGeneration.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    take: safeLimit,
    select: {
      id: true,
      taskType: true,
      promptVersion: true,
      provider: true,
      model: true,
      inputContext: true,
      outputData: true,
      warnings: true,
      status: true,
      promptTokens: true,
      completionTokens: true,
      reviewedAt: true,
      createdAt: true,
    },
  });
}

export async function reviewAIGeneration(
  ctx: AuthContext,
  generationId: string,
  rawInput: z.input<typeof reviewAIGenerationSchema>,
  ipAddress?: string | null,
) {
  const parsed = reviewAIGenerationSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError("VALIDATION_ERROR", "Decisão de revisão inválida.", 400);
  }

  const existing = await prisma.aIGeneration.findFirst({
    where: { id: generationId, tenantId: ctx.tenantId },
    select: { id: true, status: true },
  });

  if (!existing) {
    throw new AppDomainError("NOT_FOUND", "Geração de IA não encontrada.", 404);
  }

  const updated = await prisma.aIGeneration.update({
    where: { id: existing.id },
    data: {
      status: parsed.data.decision,
      reviewedByUserId: ctx.userId,
      reviewedAt: new Date(),
    },
    select: {
      id: true,
      status: true,
      reviewedAt: true,
    },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "ai.review",
    resource: "ai_generation",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
    metadata: { decision: updated.status },
  });

  return updated;
}
