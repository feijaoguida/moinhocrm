import { ContentStatus, ErrorLogLevel, LeadStatus } from "@prisma/client";
import { z } from "zod";
import { AppDomainError } from "@/lib/http/route-errors";
import { sendLeadNotificationEmail } from "@/lib/mail/smtp";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/modules/audit/service";
import type { AuthContext } from "@/modules/auth/types";
import { recordSystemError } from "@/modules/error-logs/service";

export const submitPublicLeadSchema = z.object({
  productId: z.string().trim().min(1).nullable().optional(),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).nullable().optional(),
  company: z.string().trim().max(160).nullable().optional(),
  message: z.string().trim().min(5).max(3000),
  source: z.string().trim().min(1).max(64).default("contact-form"),
  originPath: z.string().trim().max(300).nullable().optional(),
  consentAccepted: z.boolean().refine((val) => val === true, {
    message: "É necessário aceitar o consentimento de privacidade (LGPD) para enviar.",
  }),
  consentVersion: z.string().trim().max(32).default("v1"),
  website: z.string().max(200).optional(),
});

export const updateLeadStatusSchema = z.object({
  status: z.nativeEnum(LeadStatus),
  notes: z.string().trim().max(2000).nullable().optional(),
});

/**
 * Neutralizes CSV formula injection (cells starting with =, +, -, @, tab, CR) and quotes safely.
 */
export function escapeCsvCell(rawValue: string | null | undefined): string {
  const value = (rawValue ?? "").replace(/\r?\n/g, " ");
  const neutralized = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildLeadsCsv(
  leads: ReadonlyArray<{
    createdAt: Date | string;
    name: string;
    email: string;
    phone: string | null;
    company: string | null;
    status: string;
    source: string;
    originPath: string | null;
    product: { name: string } | null;
    message: string;
    notes: string | null;
    consentAccepted: boolean;
  }>,
): string {
  const header = [
    "Data/Hora",
    "Nome",
    "Email",
    "Telefone",
    "Empresa",
    "Equipamento",
    "Status",
    "Origem",
    "Pagina",
    "Consentimento LGPD",
    "Mensagem",
    "Anotacoes",
  ]
    .map(escapeCsvCell)
    .join(",");

  const rows = leads.map((lead) =>
    [
      typeof lead.createdAt === "string" ? lead.createdAt : lead.createdAt.toISOString(),
      lead.name,
      lead.email,
      lead.phone,
      lead.company,
      lead.product?.name ?? "",
      lead.status,
      lead.source,
      lead.originPath,
      lead.consentAccepted ? "Sim" : "Nao",
      lead.message,
      lead.notes,
    ]
      .map(escapeCsvCell)
      .join(","),
  );

  return `\uFEFF${[header, ...rows].join("\n")}\n`;
}

/**
 * Persists a public quote/contact lead strictly scoped to the host-resolved tenantId.
 */
export async function submitPublicLead(
  tenantId: string,
  rawInput: z.input<typeof submitPublicLeadSchema>,
  ipAddress?: string | null,
) {
  const parsed = submitPublicLeadSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos no formulário de contato.",
      400,
    );
  }

  const data = parsed.data;
  let productName: string | null = null;
  if (data.productId) {
    const product = await prisma.product.findFirst({
      where: {
        id: data.productId,
        tenantId,
        status: ContentStatus.PUBLISHED,
      },
      select: { id: true, name: true },
    });
    if (!product) {
      throw new AppDomainError("INVALID_PRODUCT", "Produto informado não encontrado.", 400);
    }
    productName = product.name;
  }

  const lead = await prisma.lead.create({
    data: {
      tenantId,
      productId: data.productId ?? null,
      name: data.name,
      email: data.email.toLowerCase(),
      phone: data.phone ?? null,
      company: data.company ?? null,
      message: data.message,
      source: data.source,
      originPath: data.originPath ?? null,
      consentAccepted: true,
      consentAt: new Date(),
      consentVersion: data.consentVersion,
      status: LeadStatus.NEW,
      ipAddress: ipAddress ?? null,
    },
    select: {
      id: true,
      status: true,
      createdAt: true,
    },
  });

  await recordAuditLog({
    tenantId,
    action: "leads.submitted",
    resource: "lead",
    resourceId: lead.id,
    ipAddress: ipAddress ?? null,
    metadata: {
      source: data.source,
      originPath: data.originPath ?? null,
      hasProduct: Boolean(data.productId),
      consentVersion: data.consentVersion,
    },
  });

  // Non-blocking SMTP notification (never fails lead submission if SMTP is down/unconfigured)
  try {
    const settings = await prisma.siteSetting.findUnique({
      where: { tenantId },
      select: { brandName: true, contactEmail: true, leadNotificationEmail: true },
    });
    const recipient = settings?.leadNotificationEmail || settings?.contactEmail;
    if (recipient) {
      await sendLeadNotificationEmail({
        to: recipient,
        brandName: settings?.brandName || "MoinhoCMS",
        leadName: data.name,
        leadEmail: data.email.toLowerCase(),
        leadPhone: data.phone,
        leadCompany: data.company,
        productName,
        originPath: data.originPath,
        message: data.message,
      });
    }
  } catch (err) {
    console.error(
      "[SMTP] Failed to send lead notification:",
      err instanceof Error ? err.message : err,
    );
    void recordSystemError({
      level: ErrorLogLevel.WARN,
      source: "smtp",
      code: "SMTP_SEND_FAILED",
      tenantId,
      path: data.originPath ?? null,
      error: err,
    });
  }

  return lead;
}

/**
 * Lists leads strictly scoped to tenantId.
 */
export async function listLeads(
  tenantId: string,
  options?: { status?: LeadStatus; search?: string; limit?: number; cursor?: string },
) {
  const limit = Math.min(Math.max(options?.limit ?? 50, 1), 200);
  const search = options?.search?.trim();

  return prisma.lead.findMany({
    where: {
      tenantId,
      ...(options?.status ? { status: options.status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
              { company: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...(options?.cursor ? { cursor: { id: options.cursor }, skip: 1 } : {}),
    take: limit,
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      company: true,
      message: true,
      source: true,
      originPath: true,
      consentAccepted: true,
      consentAt: true,
      status: true,
      notes: true,
      createdAt: true,
      product: {
        select: { id: true, name: true, slug: true },
      },
    },
  });
}

/**
 * Updates lead triage status and internal notes within the authenticated active tenant.
 */
export async function updateLeadStatus(
  ctx: AuthContext,
  leadId: string,
  rawInput: z.input<typeof updateLeadStatusSchema>,
  ipAddress?: string | null,
) {
  const parsed = updateLeadStatusSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError("VALIDATION_ERROR", "Status de lead inválido.", 400);
  }

  const current = await prisma.lead.findFirst({
    where: { id: leadId, tenantId: ctx.tenantId },
    select: { id: true, status: true, notes: true },
  });

  if (!current) {
    throw new AppDomainError("NOT_FOUND", "Lead não encontrado.", 404);
  }

  const updated = await prisma.lead.update({
    where: { id: current.id },
    data: {
      status: parsed.data.status,
      notes: parsed.data.notes !== undefined ? parsed.data.notes : current.notes,
    },
    select: {
      id: true,
      status: true,
      notes: true,
      updatedAt: true,
    },
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "leads.update",
    resource: "lead",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
    metadata: { from: current.status, to: updated.status },
  });

  return updated;
}
