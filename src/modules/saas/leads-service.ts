import { LeadStatus } from "@prisma/client";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { AppDomainError } from "@/lib/http/route-errors";
import { escapeHtml, sendSmtpMail } from "@/lib/mail/smtp";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/modules/audit/service";
import type { AuthContext, PlatformAuthContext } from "@/modules/auth/types";

const emptyToNull = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? null : value;

export const submitPlatformLeadSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome completo.").max(120),
  email: z.string().trim().email("Informe um e-mail corporativo válido.").max(160),
  phone: z.preprocess(emptyToNull, z.string().trim().max(40).nullable().optional()),
  company: z.preprocess(emptyToNull, z.string().trim().max(140).nullable().optional()),
  segment: z.preprocess(emptyToNull, z.string().trim().max(120).nullable().optional()),
  desiredPlan: z.preprocess(
    emptyToNull,
    z.enum(["starter", "professional", "enterprise"]).nullable().optional(),
  ),
  message: z
    .string()
    .trim()
    .min(5, "Conte brevemente o que você precisa no site ou catálogo.")
    .max(2000),
  source: z.string().trim().max(80).default("saas-landing"),
  originPath: z.preprocess(emptyToNull, z.string().trim().max(255).nullable().optional()),
  consentAccepted: z
    .boolean()
    .refine((val) => val === true, "É necessário concordar com o tratamento dos dados (LGPD)."),
  consentVersion: z.string().trim().max(20).default("v1"),
});

export const updatePlatformLeadSchema = z.object({
  status: z.nativeEnum(LeadStatus).optional(),
  notes: z.string().trim().max(4000).nullable().optional(),
  convertedTenantId: z.string().trim().min(1).nullable().optional(),
});

const PLATFORM_LEAD_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  company: true,
  segment: true,
  desiredPlan: true,
  message: true,
  source: true,
  originPath: true,
  consentAccepted: true,
  consentAt: true,
  consentVersion: true,
  status: true,
  notes: true,
  convertedTenantId: true,
  convertedTenant: {
    select: { id: true, name: true, slug: true },
  },
  createdAt: true,
  updatedAt: true,
} as const;

export async function submitPlatformLead(
  rawInput: z.input<typeof submitPlatformLeadSchema>,
  ipAddress?: string | null,
) {
  const parsed = submitPlatformLeadSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para envio da solicitação.",
      400,
    );
  }

  const lead = await prisma.platformLead.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone ?? null,
      company: parsed.data.company ?? null,
      segment: parsed.data.segment ?? null,
      desiredPlan: parsed.data.desiredPlan ?? null,
      message: parsed.data.message,
      source: parsed.data.source,
      originPath: parsed.data.originPath ?? "/",
      consentAccepted: true,
      consentAt: new Date(),
      consentVersion: parsed.data.consentVersion,
      status: LeadStatus.NEW,
      ipAddress: ipAddress ?? null,
    },
    select: PLATFORM_LEAD_SELECT,
  });

  // Notify platform owner via SMTP when configured (best-effort, never fails public submission)
  try {
    const env = getServerEnv();
    const notifyTo = process.env.PLATFORM_LEAD_NOTIFICATION_EMAIL || env.SMTP_FROM || env.SMTP_USER;
    if (notifyTo) {
      await sendSmtpMail({
        to: notifyTo,
        subject: `[MoinhoCMS SaaS] Novo pedido de demonstração — ${lead.company || lead.name}`,
        text: [
          `Nome: ${lead.name}`,
          `E-mail: ${lead.email}`,
          lead.phone ? `Telefone: ${lead.phone}` : null,
          lead.company ? `Empresa: ${lead.company}` : null,
          lead.segment ? `Segmento: ${lead.segment}` : null,
          lead.desiredPlan ? `Perfil de interesse: ${lead.desiredPlan}` : null,
          "",
          lead.message,
        ]
          .filter(Boolean)
          .join("\n"),
        html: `
          <div style="font-family: Arial, sans-serif; color: #241F21; max-width: 600px;">
            <h2 style="margin: 0 0 12px;">Novo lead comercial — MoinhoCMS SaaS</h2>
            <p><strong>Nome:</strong> ${escapeHtml(lead.name)}</p>
            <p><strong>E-mail:</strong> ${escapeHtml(lead.email)}</p>
            ${lead.phone ? `<p><strong>Telefone / WhatsApp:</strong> ${escapeHtml(lead.phone)}</p>` : ""}
            ${lead.company ? `<p><strong>Empresa:</strong> ${escapeHtml(lead.company)}</p>` : ""}
            ${lead.segment ? `<p><strong>Segmento:</strong> ${escapeHtml(lead.segment)}</p>` : ""}
            ${lead.desiredPlan ? `<p><strong>Plano de interesse:</strong> ${escapeHtml(lead.desiredPlan)}</p>` : ""}
            <hr style="border: 0; border-top: 1px solid #D4D6D9; margin: 16px 0;" />
            <p style="white-space: pre-line;">${escapeHtml(lead.message)}</p>
          </div>
        `,
      });
    }
  } catch (error) {
    console.error("[saas-leads] SMTP notification failed:", error);
  }

  return lead;
}

export async function listPlatformLeads(filters?: { status?: LeadStatus; search?: string }) {
  const search = filters?.search?.trim();
  return prisma.platformLead.findMany({
    where: {
      ...(filters?.status ? { status: filters.status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
              { company: { contains: search, mode: "insensitive" } },
              { segment: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: PLATFORM_LEAD_SELECT,
  });
}

export async function getPlatformLeadById(id: string) {
  return prisma.platformLead.findUnique({
    where: { id },
    select: PLATFORM_LEAD_SELECT,
  });
}

export async function updatePlatformLead(
  ctx: PlatformAuthContext | AuthContext,
  leadId: string,
  rawInput: z.input<typeof updatePlatformLeadSchema>,
  ipAddress?: string | null,
) {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }

  const parsed = updatePlatformLeadSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para atualizar lead.",
      400,
    );
  }

  const existing = await prisma.platformLead.findUnique({
    where: { id: leadId },
    select: { id: true, status: true },
  });
  if (!existing) {
    throw new AppDomainError("NOT_FOUND", "Lead comercial não encontrado.", 404);
  }

  const updated = await prisma.platformLead.update({
    where: { id: leadId },
    data: {
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
      ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
      ...(parsed.data.convertedTenantId !== undefined
        ? { convertedTenantId: parsed.data.convertedTenantId }
        : {}),
    },
    select: PLATFORM_LEAD_SELECT,
  });

  await recordAuditLog({
    tenantId: null,
    actorUserId: ctx.userId,
    action: "backoffice.platform_lead.update",
    resource: "platform_lead",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
    metadata: {
      previousStatus: existing.status,
      nextStatus: updated.status,
      convertedTenantId: updated.convertedTenantId,
    },
  });

  return updated;
}
