import crypto from "node:crypto";
import { ErrorLogLevel, Prisma } from "@prisma/client";
import { z } from "zod";
import { AppDomainError } from "@/lib/http/errors";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/modules/audit/service";
import type { PlatformAuthContext } from "@/modules/auth/types";
import { getPlatformSettings } from "@/modules/platform/service";

const MAX_MESSAGE_LEN = 1000;
const MAX_STACK_LEN = 4000;

const SENSITIVE_KEY_PATTERN =
  /password|token|secret|authorization|cookie|apikey|api_key|database_url|storage_|private_key|session/i;

const SECRET_VALUE_PATTERNS: Array<[RegExp, string]> = [
  [/postgres(?:ql)?:\/\/[^\s"'`]+/gi, "postgres://[REDACTED]"],
  [/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]"],
  [/\bsk-[A-Za-z0-9_-]{12,}\b/g, "sk-[REDACTED]"],
  [/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, "[JWT_REDACTED]"],
  [/(password|secret|token|api_?key|authorization)=([^\s&"']+)/gi, "$1=[REDACTED]"],
];

export function redactSensitiveText(input: string): string {
  let out = input;
  for (const [pattern, replacement] of SECRET_VALUE_PATTERNS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

export function sanitizeMetadata(raw: unknown, depth = 0): Prisma.InputJsonValue | undefined {
  if (raw === null || raw === undefined) return undefined;
  if (depth > 4) return "[MAX_DEPTH]";

  if (typeof raw === "string") {
    return redactSensitiveText(raw).slice(0, 500);
  }
  if (typeof raw === "number" || typeof raw === "boolean") {
    return raw;
  }
  if (Array.isArray(raw)) {
    return raw.slice(0, 20).map((item) => sanitizeMetadata(item, depth + 1) ?? null);
  }
  if (typeof raw === "object") {
    const out: Record<string, Prisma.InputJsonValue> = {};
    for (const [key, val] of Object.entries(raw).slice(0, 30)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        out[key] = "[REDACTED]";
      } else {
        const sanitized = sanitizeMetadata(val, depth + 1);
        if (sanitized !== undefined) {
          out[key] = sanitized;
        }
      }
    }
    return out;
  }
  return String(raw).slice(0, 200);
}

export function computeErrorFingerprint(input: {
  source: string;
  code?: string | null;
  path?: string | null;
  message: string;
}): string {
  const normalizedMsg = redactSensitiveText(input.message)
    .replace(/\b[0-9a-f]{8}-[0-9a-f-]{27}\b/gi, "<uuid>")
    .replace(/\bc[a-z0-9]{20,30}\b/g, "<id>")
    .replace(/\d+/g, "#")
    .slice(0, 240);

  return crypto
    .createHash("sha256")
    .update(`${input.source}|${input.code ?? ""}|${input.path ?? ""}|${normalizedMsg}`)
    .digest("hex");
}

export interface RecordSystemErrorInput {
  level?: ErrorLogLevel;
  source: string;
  code?: string | null;
  message?: string | null;
  error?: unknown;
  path?: string | null;
  method?: string | null;
  statusCode?: number | null;
  tenantId?: string | null;
  userId?: string | null;
  requestId?: string | null;
  metadata?: unknown;
}

/**
 * Safely captures sanitized runtime/application errors with 24h fingerprint deduplication.
 * Never throws so callers (error handlers, proxy, cron, SMTP) remain resilient.
 */
export async function recordSystemError(input: RecordSystemErrorInput): Promise<void> {
  try {
    const rawMsg =
      input.message ??
      (input.error instanceof Error
        ? input.error.message
        : typeof input.error === "string"
          ? input.error
          : "Erro interno desconhecido");
    const rawStack = input.error instanceof Error ? (input.error.stack ?? null) : null;

    const cleanMessage = redactSensitiveText(rawMsg || "Erro desconhecido").slice(
      0,
      MAX_MESSAGE_LEN,
    );
    const cleanStack = rawStack ? redactSensitiveText(rawStack).slice(0, MAX_STACK_LEN) : null;
    const cleanPath = input.path ? redactSensitiveText(input.path).slice(0, 300) : null;
    const fingerprint = computeErrorFingerprint({
      source: input.source,
      code: input.code,
      path: cleanPath,
      message: cleanMessage,
    });
    const cleanMeta = sanitizeMetadata(input.metadata);

    const windowStart = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const existing = await prisma.systemErrorLog.findFirst({
      where: {
        fingerprint,
        resolvedAt: null,
        lastSeenAt: { gte: windowStart },
      },
      orderBy: { lastSeenAt: "desc" },
      select: { id: true },
    });

    if (existing) {
      await prisma.systemErrorLog.update({
        where: { id: existing.id },
        data: {
          occurrences: { increment: 1 },
          lastSeenAt: new Date(),
          ...(cleanStack ? { stack: cleanStack } : {}),
          ...(cleanMeta !== undefined ? { metadata: cleanMeta } : {}),
        },
      });
      return;
    }

    await prisma.systemErrorLog.create({
      data: {
        level: input.level ?? ErrorLogLevel.ERROR,
        source: input.source.slice(0, 60),
        code: input.code ? input.code.slice(0, 80) : null,
        message: cleanMessage,
        stack: cleanStack,
        path: cleanPath,
        method: input.method ? input.method.slice(0, 16) : null,
        statusCode: input.statusCode ?? null,
        tenantId: input.tenantId ?? null,
        userId: input.userId ?? null,
        requestId: input.requestId ? input.requestId.slice(0, 100) : null,
        fingerprint,
        metadata: cleanMeta,
      },
    });
  } catch (captureErr) {
    console.error("[error-logs] failed to persist error log:", captureErr);
  }
}

export const listErrorLogsFilterSchema = z.object({
  level: z.nativeEnum(ErrorLogLevel).optional(),
  source: z.string().trim().max(60).optional(),
  tenantId: z.string().trim().max(80).optional(),
  status: z.enum(["all", "open", "resolved"]).default("open"),
  search: z.string().trim().max(120).optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(5).max(100).default(25),
});

export async function getErrorLogsSummary() {
  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [total, openCount, resolvedCount, last24hCount, fatalOpenCount, platform] =
    await Promise.all([
      prisma.systemErrorLog.count(),
      prisma.systemErrorLog.count({ where: { resolvedAt: null } }),
      prisma.systemErrorLog.count({ where: { resolvedAt: { not: null } } }),
      prisma.systemErrorLog.count({ where: { lastSeenAt: { gte: since24h } } }),
      prisma.systemErrorLog.count({
        where: { resolvedAt: null, level: { in: [ErrorLogLevel.ERROR, ErrorLogLevel.FATAL] } },
      }),
      getPlatformSettings(),
    ]);

  return {
    total,
    openCount,
    resolvedCount,
    last24hCount,
    fatalOpenCount,
    retentionDays: platform.errorLogRetentionDays,
    autoRecycleEnabled: platform.errorLogAutoRecycleEnabled,
    maxRows: platform.errorLogMaxRows,
  };
}

export async function listErrorLogs(
  rawFilters?: Partial<z.input<typeof listErrorLogsFilterSchema>>,
) {
  const parsed = listErrorLogsFilterSchema.parse(rawFilters ?? {});
  const where: Prisma.SystemErrorLogWhereInput = {
    ...(parsed.level ? { level: parsed.level } : {}),
    ...(parsed.source ? { source: parsed.source } : {}),
    ...(parsed.tenantId ? { tenantId: parsed.tenantId } : {}),
    ...(parsed.status === "open"
      ? { resolvedAt: null }
      : parsed.status === "resolved"
        ? { resolvedAt: { not: null } }
        : {}),
    ...(parsed.search
      ? {
          OR: [
            { message: { contains: parsed.search, mode: "insensitive" } },
            { path: { contains: parsed.search, mode: "insensitive" } },
            { code: { contains: parsed.search, mode: "insensitive" } },
            { source: { contains: parsed.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const skip = (parsed.page - 1) * parsed.pageSize;
  const [items, total, summary, sourceRows] = await Promise.all([
    prisma.systemErrorLog.findMany({
      where,
      orderBy: [{ lastSeenAt: "desc" }],
      skip,
      take: parsed.pageSize,
      include: {
        tenant: { select: { id: true, name: true, slug: true } },
      },
    }),
    prisma.systemErrorLog.count({ where }),
    getErrorLogsSummary(),
    prisma.systemErrorLog.findMany({
      distinct: ["source"],
      select: { source: true },
      orderBy: { source: "asc" },
    }),
  ]);

  return {
    items: items.map((row) => ({
      id: row.id,
      level: row.level,
      source: row.source,
      code: row.code,
      message: row.message,
      stack: row.stack,
      path: row.path,
      method: row.method,
      statusCode: row.statusCode,
      tenantId: row.tenantId,
      tenant: row.tenant,
      userId: row.userId,
      occurrences: row.occurrences,
      metadata: row.metadata,
      resolvedAt: row.resolvedAt ? row.resolvedAt.toISOString() : null,
      resolvedByUserId: row.resolvedByUserId,
      firstSeenAt: row.firstSeenAt.toISOString(),
      lastSeenAt: row.lastSeenAt.toISOString(),
    })),
    total,
    page: parsed.page,
    pageSize: parsed.pageSize,
    sources: sourceRows.map((s) => s.source),
    summary,
  };
}

export async function updateErrorLogResolution(
  ctx: PlatformAuthContext,
  id: string,
  resolved: boolean,
  ipAddress?: string | null,
) {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }

  const existing = await prisma.systemErrorLog.findUnique({
    where: { id },
    select: { id: true, source: true, code: true },
  });
  if (!existing) {
    throw new AppDomainError("NOT_FOUND", "Log de erro não encontrado.", 404);
  }

  const updated = await prisma.systemErrorLog.update({
    where: { id },
    data: resolved
      ? { resolvedAt: new Date(), resolvedByUserId: ctx.userId }
      : { resolvedAt: null, resolvedByUserId: null },
    select: { id: true, resolvedAt: true, resolvedByUserId: true },
  });

  await recordAuditLog({
    tenantId: null,
    actorUserId: ctx.userId,
    action: resolved ? "backoffice.error_logs.resolve" : "backoffice.error_logs.reopen",
    resource: "system_error_log",
    resourceId: id,
    ipAddress: ipAddress ?? null,
    metadata: { source: existing.source, code: existing.code },
  });

  return updated;
}

export async function deleteErrorLog(
  ctx: PlatformAuthContext,
  id: string,
  ipAddress?: string | null,
) {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }

  const existing = await prisma.systemErrorLog.findUnique({
    where: { id },
    select: { id: true, source: true, code: true },
  });
  if (!existing) {
    throw new AppDomainError("NOT_FOUND", "Log de erro não encontrado.", 404);
  }

  await prisma.systemErrorLog.delete({ where: { id } });

  await recordAuditLog({
    tenantId: null,
    actorUserId: ctx.userId,
    action: "backoffice.error_logs.delete",
    resource: "system_error_log",
    resourceId: id,
    ipAddress: ipAddress ?? null,
    metadata: { source: existing.source, code: existing.code },
  });

  return { deleted: true, id };
}

export const recycleErrorLogsSchema = z.object({
  mode: z.enum(["retention", "resolved", "all"]),
  olderThanDays: z.number().int().min(0).max(365).optional(),
  maxRows: z.number().int().min(0).max(100_000).optional(),
});

/**
 * Recycles system error logs according to retention policy, resolved status, or full purge.
 */
export async function recycleErrorLogs(options: {
  mode: "retention" | "resolved" | "all";
  olderThanDays?: number;
  maxRows?: number;
  actorUserId?: string | null;
  ipAddress?: string | null;
}) {
  let deletedCount = 0;

  if (options.mode === "all") {
    const res = await prisma.systemErrorLog.deleteMany({});
    deletedCount = res.count;
  } else if (options.mode === "resolved") {
    const res = await prisma.systemErrorLog.deleteMany({
      where: { resolvedAt: { not: null } },
    });
    deletedCount = res.count;
  } else {
    const platform = await getPlatformSettings();
    const days = options.olderThanDays ?? platform.errorLogRetentionDays;
    const maxRows = options.maxRows ?? platform.errorLogMaxRows;
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const expired = await prisma.systemErrorLog.deleteMany({
      where: { lastSeenAt: { lt: cutoff } },
    });
    deletedCount += expired.count;

    const currentCount = await prisma.systemErrorLog.count();
    if (currentCount > maxRows) {
      const excess = currentCount - maxRows;
      // Prefer recycling resolved logs first, then oldest open logs
      const overflowRows = await prisma.systemErrorLog.findMany({
        orderBy: [{ resolvedAt: "desc" }, { lastSeenAt: "asc" }],
        take: excess,
        select: { id: true },
      });
      if (overflowRows.length > 0) {
        const overflowDeleted = await prisma.systemErrorLog.deleteMany({
          where: { id: { in: overflowRows.map((r) => r.id) } },
        });
        deletedCount += overflowDeleted.count;
      }
    }
  }

  const remainingCount = await prisma.systemErrorLog.count();

  if (options.actorUserId) {
    await recordAuditLog({
      tenantId: null,
      actorUserId: options.actorUserId,
      action: "backoffice.error_logs.recycle",
      resource: "system_error_log",
      ipAddress: options.ipAddress ?? null,
      metadata: {
        mode: options.mode,
        olderThanDays: options.olderThanDays ?? null,
        deletedCount,
        remainingCount,
      },
    });
  }

  return { deletedCount, remainingCount };
}
