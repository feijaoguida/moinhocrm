import { z } from "zod";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { isSafeHref } from "@/lib/security/sanitize";
import { normalizeSlug } from "@/lib/validation/slug";
import { recordAuditLog } from "@/modules/audit/service";
import type { AuthContext } from "@/modules/auth/types";

export const upsertMenuInputSchema = z.object({
  key: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(120),
  items: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(80),
        href: z
          .string()
          .trim()
          .min(1)
          .max(500)
          .refine((val) => isSafeHref(val), "URL de item de menu inválida."),
        openInNewTab: z.boolean().optional(),
        parentIndex: z.number().int().min(0).nullable().optional(),
      }),
    )
    .max(50),
});

/**
 * Lists navigation menus and ordered items strictly within the provided tenantId.
 */
export async function listMenus(tenantId: string) {
  return prisma.menu.findMany({
    where: { tenantId },
    orderBy: { key: "asc" },
    take: 20,
    select: {
      id: true,
      key: true,
      name: true,
      updatedAt: true,
      items: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          parentId: true,
          label: true,
          href: true,
          position: true,
          openInNewTab: true,
        },
      },
    },
  });
}

/**
 * Fetches a single navigation menu by key for public or admin rendering.
 */
export async function getMenuByKey(tenantId: string, rawKey: string) {
  const key = normalizeSlug(rawKey);
  if (!key) {
    return null;
  }

  return prisma.menu.findUnique({
    where: {
      tenantId_key: {
        tenantId,
        key,
      },
    },
    select: {
      id: true,
      key: true,
      name: true,
      items: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          parentId: true,
          label: true,
          href: true,
          position: true,
          openInNewTab: true,
        },
      },
    },
  });
}

/**
 * Atomically upserts a tenant menu and replaces its ordered items.
 */
export async function upsertMenuWithItems(
  ctx: AuthContext,
  rawInput: z.input<typeof upsertMenuInputSchema>,
  ipAddress?: string | null,
) {
  const parsed = upsertMenuInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dados inválidos para menu.",
      400,
    );
  }

  const key = normalizeSlug(parsed.data.key);
  if (!key) {
    throw new AppDomainError("INVALID_KEY", "Chave de menu inválida.", 400);
  }

  const menu = await prisma.$transaction(async (tx) => {
    const upserted = await tx.menu.upsert({
      where: {
        tenantId_key: {
          tenantId: ctx.tenantId,
          key,
        },
      },
      update: {
        name: parsed.data.name,
      },
      create: {
        tenantId: ctx.tenantId,
        key,
        name: parsed.data.name,
      },
      select: { id: true, key: true, name: true },
    });

    await tx.menuItem.deleteMany({
      where: { menuId: upserted.id, tenantId: ctx.tenantId },
    });

    if (parsed.data.items.length > 0) {
      const createdByIndex = new Map<number, string>();

      // Pass 1: create root items
      for (let index = 0; index < parsed.data.items.length; index += 1) {
        const item = parsed.data.items[index];
        if (item.parentIndex !== null && item.parentIndex !== undefined) {
          continue;
        }
        const created = await tx.menuItem.create({
          data: {
            tenantId: ctx.tenantId,
            menuId: upserted.id,
            label: item.label,
            href: item.href,
            position: index,
            openInNewTab: item.openInNewTab ?? false,
          },
          select: { id: true },
        });
        createdByIndex.set(index, created.id);
      }

      // Pass 2: create child items (strictly 1 level deep)
      for (let index = 0; index < parsed.data.items.length; index += 1) {
        const item = parsed.data.items[index];
        if (item.parentIndex === null || item.parentIndex === undefined) {
          continue;
        }
        const resolvedParentId = createdByIndex.get(item.parentIndex) ?? null;
        await tx.menuItem.create({
          data: {
            tenantId: ctx.tenantId,
            menuId: upserted.id,
            parentId: resolvedParentId,
            label: item.label,
            href: item.href,
            position: index,
            openInNewTab: item.openInNewTab ?? false,
          },
        });
      }
    }

    return tx.menu.findUnique({
      where: { id: upserted.id },
      select: {
        id: true,
        key: true,
        name: true,
        items: {
          orderBy: { position: "asc" },
          select: {
            id: true,
            label: true,
            href: true,
            position: true,
            openInNewTab: true,
          },
        },
      },
    });
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "menus.upsert",
    resource: "menu",
    resourceId: menu?.id ?? null,
    ipAddress: ipAddress ?? null,
    metadata: { key, itemCount: parsed.data.items.length },
  });

  return menu;
}
