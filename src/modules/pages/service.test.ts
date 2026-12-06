import { ContentStatus } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/security/password";
import type { AuthContext } from "@/modules/auth/types";
import { addPageSection, updatePageSection } from "@/modules/page-builder/service";
import {
  createPage,
  duplicatePage,
  extractPublishedSectionsFromRevision,
  getPageById,
  getPublishedPageBySlug,
  listPageRevisions,
  publishPageDraft,
  restorePageRevision,
  setPageStatus,
  updatePage,
} from "@/modules/pages/service";

const createdTenantIds: string[] = [];
const createdUserIds: string[] = [];

function makeCtx(userId: string, tenantId: string, slug: string): AuthContext {
  return {
    userId,
    email: `editor@${slug}.test`,
    name: "Editor",
    isPlatformAdmin: false,
    sessionId: `session-${slug}`,
    tenantId,
    tenantSlug: slug,
    tenantName: slug,
    roleKey: "TENANT_ADMIN",
    roleName: "Admin",
    permissions: ["pages.read", "pages.create", "pages.update", "pages.publish", "pages.delete"],
  };
}

describe("pages service (integration & tenant isolation)", () => {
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

  it("creates revisions, enforces publish-only public visibility, and isolates tenants", async () => {
    const suffix = Date.now().toString(36);
    const tenantA = await prisma.tenant.create({
      data: { name: `Pages A ${suffix}`, slug: `pages-a-${suffix}` },
    });
    const tenantB = await prisma.tenant.create({
      data: { name: `Pages B ${suffix}`, slug: `pages-b-${suffix}` },
    });
    createdTenantIds.push(tenantA.id, tenantB.id);

    const user = await prisma.user.create({
      data: {
        email: `pages-editor-${suffix}@moinho.test`,
        name: "Pages Editor",
        passwordHash: hashPassword("TestPass#2026"),
      },
    });
    createdUserIds.push(user.id);

    const ctxA = makeCtx(user.id, tenantA.id, tenantA.slug);
    const ctxB = makeCtx(user.id, tenantB.id, tenantB.slug);

    // Create draft page in Tenant A
    const created = await createPage(ctxA, {
      title: "Soluções Industriais",
      summary: "Resumo inicial",
    });
    expect(created.status).toBe(ContentStatus.DRAFT);
    expect(created.slug).toBe("solucoes-industriais");

    // Draft must NOT appear in public query
    await expect(getPublishedPageBySlug(tenantA.id, "solucoes-industriais")).resolves.toBeNull();

    // Update page -> creates revision v2
    await updatePage(ctxA, created.id, { title: "Soluções Industriais Atualizado" });

    // Publish -> creates revision v3 and exposes in public query for Tenant A only
    await setPageStatus(ctxA, created.id, { status: ContentStatus.PUBLISHED });

    const withRevisions = await getPageById(tenantA.id, created.id);
    expect(withRevisions?.revisions).toHaveLength(3);
    expect(withRevisions?.revisions[0]?.version).toBe(3);

    const publicA = await getPublishedPageBySlug(tenantA.id, "solucoes-industriais");
    expect(publicA?.id).toBe(created.id);

    // Tenant B cannot fetch Tenant A's page publicly or via admin query/update
    await expect(getPublishedPageBySlug(tenantB.id, "solucoes-industriais")).resolves.toBeNull();
    await expect(getPageById(tenantB.id, created.id)).resolves.toBeNull();
    await expect(updatePage(ctxB, created.id, { title: "Hijack" })).rejects.toThrow(AppDomainError);

    // Add a section before duplicating -> duplication must clone sections
    await prisma.pageSection.create({
      data: {
        tenantId: tenantA.id,
        pageId: created.id,
        type: "hero",
        position: 0,
        variant: "default",
        data: { headline: "Hero Original" },
      },
    });

    // Duplication creates draft copy with cloned sections
    const copy = await duplicatePage(ctxA, created.id);
    expect(copy.status).toBe(ContentStatus.DRAFT);
    expect(copy.slug).toBe("solucoes-industriais-copia");
    const clonedSections = await prisma.pageSection.findMany({ where: { pageId: copy.id } });
    expect(clonedSections).toHaveLength(1);
    expect(clonedSections[0]?.type).toBe("hero");
  });

  it("separates published snapshot from draft edits and restores previous revisions", async () => {
    const suffix = `${Date.now().toString(36)}-rev`;
    const tenant = await prisma.tenant.create({
      data: { name: `Pages Rev ${suffix}`, slug: `pages-rev-${suffix}` },
    });
    createdTenantIds.push(tenant.id);

    const user = await prisma.user.create({
      data: {
        email: `pages-rev-${suffix}@moinho.test`,
        name: "Pages Rev Editor",
        passwordHash: hashPassword("TestPass#2026"),
      },
    });
    createdUserIds.push(user.id);

    const ctx = makeCtx(user.id, tenant.id, tenant.slug);
    const page = await createPage(ctx, { title: "Institucional", slug: "institucional" });
    const section = await addPageSection(ctx, page.id, {
      type: "hero",
      data: { headline: "Versão Publicada", subheadline: "Texto v1" },
    });

    await setPageStatus(ctx, page.id, { status: ContentStatus.PUBLISHED });

    const publishedBeforeEdit = await getPublishedPageBySlug(tenant.id, "institucional");
    const sectionsBeforeEdit = extractPublishedSectionsFromRevision(
      publishedBeforeEdit?.publishedRevision?.snapshot,
    );
    expect(sectionsBeforeEdit).toHaveLength(1);
    expect((sectionsBeforeEdit?.[0]?.data as { headline?: string }).headline).toBe(
      "Versão Publicada",
    );

    const revisionsBeforeEdit = await listPageRevisions(tenant.id, page.id);
    const firstPublishedRevision = revisionsBeforeEdit.revisions[0];
    expect(firstPublishedRevision).toBeTruthy();

    // Edit section in draft -> must mark hasUnpublishedChanges without altering live snapshot
    await updatePageSection(ctx, page.id, section.id, {
      data: { headline: "Rascunho em Edição", subheadline: "Texto v2" },
    });

    const draftState = await getPageById(tenant.id, page.id);
    expect(draftState?.hasUnpublishedChanges).toBe(true);

    const stillPublished = await getPublishedPageBySlug(tenant.id, "institucional");
    const stillPublishedSections = extractPublishedSectionsFromRevision(
      stillPublished?.publishedRevision?.snapshot,
    );
    expect((stillPublishedSections?.[0]?.data as { headline?: string }).headline).toBe(
      "Versão Publicada",
    );

    // Publish draft -> updates live snapshot and clears hasUnpublishedChanges
    await publishPageDraft(ctx, page.id);
    const afterPublish = await getPageById(tenant.id, page.id);
    expect(afterPublish?.hasUnpublishedChanges).toBe(false);

    const liveAfterPublish = await getPublishedPageBySlug(tenant.id, "institucional");
    const liveSections = extractPublishedSectionsFromRevision(
      liveAfterPublish?.publishedRevision?.snapshot,
    );
    expect((liveSections?.[0]?.data as { headline?: string }).headline).toBe("Rascunho em Edição");

    // Restore first published revision -> restores draft sections and sets hasUnpublishedChanges
    await restorePageRevision(ctx, page.id, firstPublishedRevision.id);
    const restoredDraft = await getPageById(tenant.id, page.id);
    expect(restoredDraft?.hasUnpublishedChanges).toBe(true);
    const restoredSections = await prisma.pageSection.findMany({ where: { pageId: page.id } });
    expect(restoredSections).toHaveLength(1);
    expect((restoredSections[0]?.data as { headline?: string }).headline).toBe("Versão Publicada");
  });
});
