import { afterAll, describe, expect, it } from "vitest";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/security/password";
import type { AuthContext } from "@/modules/auth/types";
import { signPreviewToken, verifyPreviewToken } from "@/modules/page-builder/preview-token";
import {
  addPageSection,
  applyPageTemplate,
  deletePageSection,
  duplicatePageSection,
  listPageSections,
  reorderPageSections,
  updatePageSection,
} from "@/modules/page-builder/service";
import { createPage } from "@/modules/pages/service";

const createdTenantIds: string[] = [];
const createdUserIds: string[] = [];

function makeCtx(userId: string, tenantId: string, slug: string): AuthContext {
  return {
    userId,
    email: `builder@${slug}.test`,
    name: "Builder",
    isPlatformAdmin: false,
    sessionId: `session-${slug}`,
    tenantId,
    tenantSlug: slug,
    tenantName: slug,
    roleKey: "TENANT_ADMIN",
    roleName: "Admin",
    permissions: ["pages.read", "pages.create", "pages.update", "pages.publish"],
  };
}

describe("page builder service and preview token (integration)", () => {
  afterAll(async () => {
    if (createdTenantIds.length > 0) {
      await prisma.auditLog.deleteMany({
        where: { tenantId: { in: createdTenantIds } },
      });
      await prisma.tenant.deleteMany({
        where: { id: { in: createdTenantIds } },
      });
    }
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
    await prisma.$disconnect();
  });

  it("adds, updates, reorders, duplicates, deletes sections, applies templates, and isolates tenants", async () => {
    const suffix = Date.now().toString(36);
    const tenantA = await prisma.tenant.create({
      data: { name: `PB A ${suffix}`, slug: `pb-a-${suffix}` },
    });
    const tenantB = await prisma.tenant.create({
      data: { name: `PB B ${suffix}`, slug: `pb-b-${suffix}` },
    });
    createdTenantIds.push(tenantA.id, tenantB.id);

    const user = await prisma.user.create({
      data: {
        email: `pb-editor-${suffix}@moinho.test`,
        name: "PB Editor",
        passwordHash: hashPassword("StrongPass#2026"),
      },
    });
    createdUserIds.push(user.id);

    const ctxA = makeCtx(user.id, tenantA.id, tenantA.slug);
    const ctxB = makeCtx(user.id, tenantB.id, tenantB.slug);

    const pageA = await createPage(ctxA, { title: "Landing Industrial" });

    const s1 = await addPageSection(ctxA, pageA.id, { type: "hero", variant: "centered" });
    const s2 = await addPageSection(ctxA, pageA.id, { type: "cta" });
    expect(s1.position).toBe(0);
    expect(s2.position).toBe(1);

    const updated = await updatePageSection(ctxA, pageA.id, s1.id, {
      variant: "split",
      data: { headline: "Título atualizado" },
    });
    expect(updated.variant).toBe("split");

    const reordered = await reorderPageSections(ctxA, pageA.id, [s2.id, s1.id]);
    expect(reordered[0]?.id).toBe(s2.id);
    expect(reordered[1]?.id).toBe(s1.id);

    const dup = await duplicatePageSection(ctxA, pageA.id, s2.id);
    expect(dup.position).toBe(2);

    await deletePageSection(ctxA, pageA.id, dup.id);
    const afterDelete = await listPageSections(tenantA.id, pageA.id);
    expect(afterDelete).toHaveLength(2);

    // Cross-tenant isolation checks
    await expect(listPageSections(tenantB.id, pageA.id)).rejects.toThrow(AppDomainError);
    await expect(addPageSection(ctxB, pageA.id, { type: "hero" })).rejects.toThrow(AppDomainError);
    await expect(updatePageSection(ctxB, pageA.id, s1.id, { isVisible: false })).rejects.toThrow(
      AppDomainError,
    );
    await expect(reorderPageSections(ctxB, pageA.id, [s1.id, s2.id])).rejects.toThrow(
      AppDomainError,
    );
    await expect(deletePageSection(ctxB, pageA.id, s1.id)).rejects.toThrow(AppDomainError);

    // Apply controlled template
    const templated = await applyPageTemplate(ctxA, pageA.id, "industrial-landing");
    expect(templated).toHaveLength(6);
    expect(templated[0]?.type).toBe("hero");

    // Preview token scoped to page and tenant
    const token = await signPreviewToken({
      userId: user.id,
      tenantId: tenantA.id,
      pageId: pageA.id,
    });
    const decoded = await verifyPreviewToken(token);
    expect(decoded).toEqual({
      userId: user.id,
      tenantId: tenantA.id,
      pageId: pageA.id,
    });
  });
});
