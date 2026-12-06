import nodemailer from "nodemailer";
import { getServerEnv } from "@/lib/env";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface LeadEmailPayload {
  to: string;
  brandName: string;
  leadName: string;
  leadEmail: string;
  leadPhone?: string | null;
  leadCompany?: string | null;
  productName?: string | null;
  originPath?: string | null;
  message: string;
}

/**
 * Sends a transactional lead notification email via SMTP when configured.
 * Never throws on unconfigured SMTP; callers should still wrap in try/catch for network failures.
 */
export async function sendSmtpMail(input: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<{ sent: boolean; skipped?: boolean }> {
  const env = getServerEnv();
  if (!env.SMTP_HOST || !input.to.trim()) {
    return { sent: false, skipped: true };
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT ?? 587,
    secure: env.SMTP_SECURE === "true",
    ...(env.SMTP_USER && env.SMTP_PASS
      ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } }
      : {}),
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 8000,
  });

  await transporter.sendMail({
    from: env.SMTP_FROM || env.SMTP_USER || "no-reply@moinho.local",
    to: input.to,
    subject: input.subject,
    text: input.text,
    html: input.html,
  });

  return { sent: true };
}

export async function sendLeadNotificationEmail(
  payload: LeadEmailPayload,
): Promise<{ sent: boolean; skipped?: boolean }> {
  const env = getServerEnv();
  if (!env.SMTP_HOST || !payload.to.trim()) {
    return { sent: false, skipped: true };
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT ?? 587,
    secure: env.SMTP_SECURE === "true",
    ...(env.SMTP_USER && env.SMTP_PASS
      ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } }
      : {}),
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 8000,
  });

  const subject = payload.productName
    ? `[${payload.brandName}] Novo orçamento: ${payload.productName}`
    : `[${payload.brandName}] Novo contato recebido pelo site`;

  const html = `
    <div style="font-family: Arial, sans-serif; color: #241F21; max-width: 600px;">
      <h2 style="margin: 0 0 12px;">Nova solicitação recebida</h2>
      <p><strong>Nome:</strong> ${escapeHtml(payload.leadName)}</p>
      <p><strong>E-mail:</strong> ${escapeHtml(payload.leadEmail)}</p>
      ${payload.leadPhone ? `<p><strong>Telefone / WhatsApp:</strong> ${escapeHtml(payload.leadPhone)}</p>` : ""}
      ${payload.leadCompany ? `<p><strong>Empresa:</strong> ${escapeHtml(payload.leadCompany)}</p>` : ""}
      ${payload.productName ? `<p><strong>Equipamento:</strong> ${escapeHtml(payload.productName)}</p>` : ""}
      ${payload.originPath ? `<p><strong>Página de origem:</strong> ${escapeHtml(payload.originPath)}</p>` : ""}
      <hr style="border: 0; border-top: 1px solid #D4D6D9; margin: 16px 0;" />
      <p style="white-space: pre-line;">${escapeHtml(payload.message)}</p>
    </div>
  `;

  await transporter.sendMail({
    from: env.SMTP_FROM ?? env.SMTP_USER ?? `noreply@moinhocms.local`,
    to: payload.to,
    replyTo: payload.leadEmail,
    subject,
    html,
  });

  return { sent: true };
}
