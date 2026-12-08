import crypto from "node:crypto";
import { z } from "zod";
import { AppDomainError } from "@/lib/http/route-errors";
import { escapeHtml, sendSmtpMail } from "@/lib/mail/smtp";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/security/password";
import { recordAuditLog } from "@/modules/audit/service";
import type { AuthContext } from "@/modules/auth/types";

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Informe sua senha atual."),
  newPassword: z.string().min(8, "A nova senha deve ter no mínimo 8 caracteres.").max(120),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Informe um e-mail válido.").max(160),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, "Token inválido."),
  newPassword: z.string().min(8, "A nova senha deve ter no mínimo 8 caracteres.").max(120),
});

function sha256Hex(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

/**
 * Changes the password of the currently authenticated user and revokes all other sessions.
 */
export async function changeOwnPassword(
  ctx: AuthContext,
  rawInput: z.input<typeof changePasswordSchema>,
  ipAddress?: string | null,
) {
  const parsed = changePasswordSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para alteração de senha.",
      400,
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: ctx.userId },
    select: { id: true, passwordHash: true, isActive: true },
  });
  if (!user || !user.isActive) {
    throw new AppDomainError("UNAUTHORIZED", "Usuário inativo ou não encontrado.", 401);
  }

  const valid = verifyPassword(parsed.data.currentPassword, user.passwordHash);
  if (!valid) {
    throw new AppDomainError("INVALID_PASSWORD", "A senha atual informada está incorreta.", 400);
  }

  if (parsed.data.currentPassword === parsed.data.newPassword) {
    throw new AppDomainError(
      "SAME_PASSWORD",
      "A nova senha deve ser diferente da senha atual.",
      400,
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: { passwordHash: hashPassword(parsed.data.newPassword) },
    });

    await tx.session.updateMany({
      where: {
        userId: user.id,
        id: { not: ctx.sessionId },
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "auth.password_change",
    resource: "user",
    resourceId: ctx.userId,
    ipAddress: ipAddress ?? null,
  });

  return { changed: true };
}

/**
 * Generates a single-use SHA-256 hashed reset token and sends instructions via SMTP if user exists.
 * Never reveals whether an email is registered.
 */
export async function requestPasswordReset(
  rawEmail: string,
  baseOrigin: string,
  ipAddress?: string | null,
): Promise<{ sent: boolean; debugToken?: string }> {
  const parsed = forgotPasswordSchema.safeParse({ email: rawEmail });
  if (!parsed.success) {
    throw new AppDomainError("VALIDATION_ERROR", "Informe um e-mail válido.", 400);
  }

  const email = parsed.data.email.toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true, isActive: true },
  });

  if (!user || !user.isActive) {
    return { sent: true };
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt,
    },
  });

  const resetUrl = `${baseOrigin.replace(/\/$/, "")}/admin/reset-password?token=${rawToken}`;

  await sendSmtpMail({
    to: user.email,
    subject: "Redefinição de senha — RKSpace",
    text: `Olá ${user.name},\n\nRecebemos uma solicitação para redefinir sua senha.\nAcesse o link abaixo (válido por 1 hora):\n${resetUrl}\n\nSe não foi você, ignore este e-mail.`,
    html: `<p>Olá <strong>${escapeHtml(user.name)}</strong>,</p><p>Recebemos uma solicitação para redefinir sua senha no painel RKSpace.</p><p><a href="${escapeHtml(resetUrl)}">Clique aqui para redefinir sua senha</a> (válido por 1 hora).</p><p>Se não foi você, ignore este e-mail.</p>`,
  }).catch(() => undefined);

  await recordAuditLog({
    tenantId: null,
    actorUserId: user.id,
    action: "auth.password_reset_requested",
    resource: "user",
    resourceId: user.id,
    ipAddress: ipAddress ?? null,
  });

  return {
    sent: true,
    ...(process.env.NODE_ENV === "test" ? { debugToken: rawToken } : {}),
  };
}

/**
 * Resets a user's password using a valid, unused, unexpired token and revokes all active sessions.
 */
export async function resetPasswordWithToken(
  rawInput: z.input<typeof resetPasswordSchema>,
  ipAddress?: string | null,
) {
  const parsed = resetPasswordSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para redefinição.",
      400,
    );
  }

  const tokenHash = sha256Hex(parsed.data.token);
  const now = new Date();

  const userId = await prisma.$transaction(async (tx) => {
    const record = await tx.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, expiresAt: true, usedAt: true },
    });

    if (!record || record.usedAt || record.expiresAt <= now) {
      throw new AppDomainError(
        "INVALID_RESET_TOKEN",
        "Token de redefinição inválido ou expirado.",
        400,
      );
    }

    await tx.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: now },
    });

    await tx.user.update({
      where: { id: record.userId },
      data: { passwordHash: hashPassword(parsed.data.newPassword) },
    });

    await tx.session.updateMany({
      where: { userId: record.userId, revokedAt: null },
      data: { revokedAt: now },
    });

    return record.userId;
  });

  await recordAuditLog({
    tenantId: null,
    actorUserId: userId,
    action: "auth.password_reset_completed",
    resource: "user",
    resourceId: userId,
    ipAddress: ipAddress ?? null,
  });

  return { reset: true };
}
