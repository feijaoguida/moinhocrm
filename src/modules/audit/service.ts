import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const SENSITIVE_KEY_PATTERN = /password|secret|token|key|authorization|cookie|hash/i;

function sanitizeValue(value: unknown): unknown {
  if (value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item));
  }
  if (typeof value === "object") {
    const sanitized: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        sanitized[k] = "[REDACTED]";
      } else {
        sanitized[k] = sanitizeValue(v);
      }
    }
    return sanitized;
  }
  return value;
}

/**
 * Redacts sensitive keys from audit log metadata prior to persistence.
 */
export function sanitizeAuditMetadata(
  metadata: Record<string, unknown> | undefined,
): Prisma.InputJsonValue | undefined {
  if (!metadata) {
    return undefined;
  }
  return sanitizeValue(metadata) as Prisma.InputJsonValue;
}

export interface RecordAuditLogInput {
  tenantId?: string | null;
  actorUserId?: string | null;
  action: string;
  resource: string;
  resourceId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}

/**
 * Persists an administrative or security audit event with redacted metadata.
 */
export async function recordAuditLog(input: RecordAuditLogInput): Promise<void> {
  await prisma.auditLog.create({
    data: {
      tenantId: input.tenantId ?? null,
      actorUserId: input.actorUserId ?? null,
      action: input.action,
      resource: input.resource,
      resourceId: input.resourceId ?? null,
      metadata: sanitizeAuditMetadata(input.metadata),
      ipAddress: input.ipAddress ?? null,
    },
  });
}

export interface ListAuditLogsOptions {
  action?: string;
  resource?: string;
  actorUserId?: string;
  from?: string;
  to?: string;
  limit?: number;
  cursor?: string;
}

/**
 * Lists tenant-scoped audit logs with optional filters and cursor pagination.
 */
export async function listAuditLogs(tenantId: string, options?: ListAuditLogsOptions) {
  const limit = Math.min(Math.max(options?.limit ?? 50, 1), 200);
  const fromDate = options?.from ? new Date(options.from) : null;
  const toDate = options?.to ? new Date(options.to) : null;

  return prisma.auditLog.findMany({
    where: {
      tenantId,
      ...(options?.action ? { action: { contains: options.action, mode: "insensitive" } } : {}),
      ...(options?.resource
        ? { resource: { contains: options.resource, mode: "insensitive" } }
        : {}),
      ...(options?.actorUserId ? { actorUserId: options.actorUserId } : {}),
      ...(fromDate && !Number.isNaN(fromDate.getTime()) ? { createdAt: { gte: fromDate } } : {}),
      ...(toDate && !Number.isNaN(toDate.getTime()) ? { createdAt: { lte: toDate } } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...(options?.cursor ? { cursor: { id: options.cursor }, skip: 1 } : {}),
    take: limit,
    select: {
      id: true,
      action: true,
      resource: true,
      resourceId: true,
      metadata: true,
      ipAddress: true,
      createdAt: true,
      actorUser: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });
}
