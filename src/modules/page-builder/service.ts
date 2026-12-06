import { ContentStatus, type Prisma } from "@prisma/client";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/modules/audit/service";
import type { AuthContext } from "@/modules/auth/types";
import { validateSectionInput } from "@/modules/page-builder/catalog";
import { getPageTemplate } from "@/modules/page-builder/templates";

async function assertOwnedPage(tenantId: string, pageId: string) {
  const page = await prisma.page.findFirst({
    where: { id: pageId, tenantId },
    select: { id: true, slug: true, templateKey: true, status: true },
  });
  if (!page) {
    throw new AppDomainError("NOT_FOUND", "Página não encontrada.", 404);
  }
  return page;
}

async function markPageUnpublishedIfPublished(
  tenantId: string,
  pageId: string,
  userId: string,
  txClient: Prisma.TransactionClient | typeof prisma = prisma,
) {
  await txClient.page.updateMany({
    where: {
      id: pageId,
      tenantId,
      status: ContentStatus.PUBLISHED,
    },
    data: {
      hasUnpublishedChanges: true,
      updatedByUserId: userId,
    },
  });
}

/**
 * Lists ordered PageSection records scoped strictly to tenantId and pageId.
 */
export async function listPageSections(
  tenantId: string,
  pageId: string,
  options?: { onlyVisible?: boolean },
) {
  await assertOwnedPage(tenantId, pageId);

  return prisma.pageSection.findMany({
    where: {
      tenantId,
      pageId,
      ...(options?.onlyVisible ? { isVisible: true } : {}),
    },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      tenantId: true,
      pageId: true,
      type: true,
      schemaVersion: true,
      position: true,
      variant: true,
      isVisible: true,
      data: true,
      updatedAt: true,
    },
  });
}

/**
 * Validates and appends a new controlled section to a tenant-owned page.
 */
export async function addPageSection(
  ctx: AuthContext,
  pageId: string,
  input: {
    type: string;
    variant?: string;
    data?: unknown;
    isVisible?: boolean;
  },
  ipAddress?: string | null,
) {
  await assertOwnedPage(ctx.tenantId, pageId);
  const validated = validateSectionInput({
    type: input.type,
    variant: input.variant,
    data: input.data,
  });

  const last = await prisma.pageSection.findFirst({
    where: { pageId, tenantId: ctx.tenantId },
    orderBy: { position: "desc" },
    select: { position: true },
  });

  const section = await prisma.pageSection.create({
    data: {
      tenantId: ctx.tenantId,
      pageId,
      type: validated.type,
      schemaVersion: validated.schemaVersion,
      variant: validated.variant,
      position: (last?.position ?? -1) + 1,
      isVisible: input.isVisible ?? true,
      data: validated.data as Prisma.InputJsonValue,
    },
    select: {
      id: true,
      tenantId: true,
      pageId: true,
      type: true,
      schemaVersion: true,
      position: true,
      variant: true,
      isVisible: true,
      data: true,
      updatedAt: true,
    },
  });

  await markPageUnpublishedIfPublished(ctx.tenantId, pageId, ctx.userId);

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "page_builder.section_add",
    resource: "page_section",
    resourceId: section.id,
    ipAddress: ipAddress ?? null,
    metadata: { pageId, type: section.type, variant: section.variant },
  });

  return section;
}

/**
 * Updates variant, visibility, or validated JSON data for a tenant-owned section.
 */
export async function updatePageSection(
  ctx: AuthContext,
  pageId: string,
  sectionId: string,
  input: {
    variant?: string;
    data?: unknown;
    isVisible?: boolean;
  },
  ipAddress?: string | null,
) {
  const existing = await prisma.pageSection.findFirst({
    where: {
      id: sectionId,
      pageId,
      tenantId: ctx.tenantId,
    },
    select: {
      id: true,
      type: true,
      variant: true,
      data: true,
      isVisible: true,
    },
  });

  if (!existing) {
    throw new AppDomainError("NOT_FOUND", "Seção não encontrada.", 404);
  }

  const validated = validateSectionInput({
    type: existing.type,
    variant: input.variant ?? existing.variant,
    data: input.data !== undefined ? input.data : existing.data,
  });

  const updated = await prisma.pageSection.update({
    where: { id: existing.id },
    data: {
      schemaVersion: validated.schemaVersion,
      variant: validated.variant,
      isVisible: input.isVisible ?? existing.isVisible,
      data: validated.data as Prisma.InputJsonValue,
    },
    select: {
      id: true,
      tenantId: true,
      pageId: true,
      type: true,
      schemaVersion: true,
      position: true,
      variant: true,
      isVisible: true,
      data: true,
      updatedAt: true,
    },
  });

  await markPageUnpublishedIfPublished(ctx.tenantId, pageId, ctx.userId);

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "page_builder.section_update",
    resource: "page_section",
    resourceId: updated.id,
    ipAddress: ipAddress ?? null,
    metadata: { pageId, type: updated.type },
  });

  return updated;
}

/**
 * Reorders all sections of a tenant-owned page atomically.
 */
export async function reorderPageSections(
  ctx: AuthContext,
  pageId: string,
  orderedSectionIds: string[],
  ipAddress?: string | null,
) {
  await assertOwnedPage(ctx.tenantId, pageId);

  const existing = await prisma.pageSection.findMany({
    where: { pageId, tenantId: ctx.tenantId },
    select: { id: true },
  });

  const existingIds = new Set(existing.map((s) => s.id));
  const uniqueIncoming = new Set(orderedSectionIds);

  if (
    orderedSectionIds.length !== existing.length ||
    uniqueIncoming.size !== existing.length ||
    orderedSectionIds.some((id) => !existingIds.has(id))
  ) {
    throw new AppDomainError(
      "INVALID_SECTION_ORDER",
      "A lista de ordenação deve conter exatamente todas as seções da página.",
      400,
    );
  }

  await prisma.$transaction(
    orderedSectionIds.map((id, position) =>
      prisma.pageSection.update({
        where: { id },
        data: { position },
      }),
    ),
  );

  await markPageUnpublishedIfPublished(ctx.tenantId, pageId, ctx.userId);

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "page_builder.sections_reorder",
    resource: "page",
    resourceId: pageId,
    ipAddress: ipAddress ?? null,
  });

  return listPageSections(ctx.tenantId, pageId);
}

/**
 * Duplicates a section inside the same tenant-owned page.
 */
export async function duplicatePageSection(
  ctx: AuthContext,
  pageId: string,
  sectionId: string,
  ipAddress?: string | null,
) {
  const existing = await prisma.pageSection.findFirst({
    where: { id: sectionId, pageId, tenantId: ctx.tenantId },
    select: {
      id: true,
      type: true,
      variant: true,
      data: true,
      isVisible: true,
    },
  });

  if (!existing) {
    throw new AppDomainError("NOT_FOUND", "Seção não encontrada.", 404);
  }

  return addPageSection(
    ctx,
    pageId,
    {
      type: existing.type,
      variant: existing.variant,
      data: existing.data,
      isVisible: existing.isVisible,
    },
    ipAddress,
  );
}

/**
 * Deletes a section owned by the active tenant and compacts positions.
 */
export async function deletePageSection(
  ctx: AuthContext,
  pageId: string,
  sectionId: string,
  ipAddress?: string | null,
) {
  const existing = await prisma.pageSection.findFirst({
    where: { id: sectionId, pageId, tenantId: ctx.tenantId },
    select: { id: true, type: true },
  });

  if (!existing) {
    throw new AppDomainError("NOT_FOUND", "Seção não encontrada.", 404);
  }

  await prisma.$transaction(async (tx) => {
    await tx.pageSection.delete({ where: { id: existing.id } });
    const remaining = await tx.pageSection.findMany({
      where: { pageId, tenantId: ctx.tenantId },
      orderBy: { position: "asc" },
      select: { id: true },
    });

    for (let i = 0; i < remaining.length; i += 1) {
      await tx.pageSection.update({
        where: { id: remaining[i].id },
        data: { position: i },
      });
    }

    await markPageUnpublishedIfPublished(ctx.tenantId, pageId, ctx.userId, tx);
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "page_builder.section_delete",
    resource: "page_section",
    resourceId: existing.id,
    ipAddress: ipAddress ?? null,
    metadata: { pageId, type: existing.type },
  });

  return { deleted: true, id: existing.id };
}

/**
 * Replaces a page's sections with a controlled template preset from code.
 */
export async function applyPageTemplate(
  ctx: AuthContext,
  pageId: string,
  templateKey: string,
  ipAddress?: string | null,
) {
  await assertOwnedPage(ctx.tenantId, pageId);
  const template = getPageTemplate(templateKey);
  if (!template) {
    throw new AppDomainError("INVALID_TEMPLATE", "Template não encontrado no catálogo.", 400);
  }

  const validatedPresets = template.sections.map((preset) =>
    validateSectionInput({
      type: preset.type,
      variant: preset.variant,
      data: preset.data,
    }),
  );

  await prisma.$transaction(async (tx) => {
    await tx.page.update({
      where: { id: pageId },
      data: { templateKey: template.key, updatedByUserId: ctx.userId },
    });

    await markPageUnpublishedIfPublished(ctx.tenantId, pageId, ctx.userId, tx);

    await tx.pageSection.deleteMany({
      where: { pageId, tenantId: ctx.tenantId },
    });

    if (validatedPresets.length > 0) {
      await tx.pageSection.createMany({
        data: validatedPresets.map((preset, index) => ({
          tenantId: ctx.tenantId,
          pageId,
          type: preset.type,
          schemaVersion: preset.schemaVersion,
          variant: preset.variant,
          position: index,
          isVisible: true,
          data: preset.data as Prisma.InputJsonValue,
        })),
      });
    }
  });

  await recordAuditLog({
    tenantId: ctx.tenantId,
    actorUserId: ctx.userId,
    action: "page_builder.apply_template",
    resource: "page",
    resourceId: pageId,
    ipAddress: ipAddress ?? null,
    metadata: { templateKey: template.key },
  });

  return listPageSections(ctx.tenantId, pageId);
}
