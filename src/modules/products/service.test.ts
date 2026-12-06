import { ContentStatus } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/security/password";
import type { AuthContext } from "@/modules/auth/types";
import {
  createCategory,
  createProduct,
  deleteCategory,
  getPublishedProductBySlug,
  getPublishedProducts,
  updateProduct,
} from "@/modules/products/service";

const createdTenantIds: string[] = [];
const createdUserIds: string[] = [];

function makeCtx(userId: string, tenantId: string, slug: string): AuthContext {
  return {
    userId,
    email: `prod@${slug}.test`,
    name: "Catalog Manager",
    isPlatformAdmin: false,
    sessionId: `session-${slug}`,
    tenantId,
    tenantSlug: slug,
    tenantName: slug,
    roleKey: "TENANT_ADMIN",
    roleName: "Admin",
    permissions: ["products.read", "products.manage"],
  };
}

describe("products and categories service (integration)", () => {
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

  it("blocks deleting categories in use, sanitizes descriptions, and isolates tenants", async () => {
    const suffix = Date.now().toString(36);
    const tenantA = await prisma.tenant.create({
      data: { name: `Prod A ${suffix}`, slug: `prod-a-${suffix}` },
    });
    const tenantB = await prisma.tenant.create({
      data: { name: `Prod B ${suffix}`, slug: `prod-b-${suffix}` },
    });
    createdTenantIds.push(tenantA.id, tenantB.id);

    const user = await prisma.user.create({
      data: {
        email: `prod-user-${suffix}@moinho.test`,
        name: "Prod User",
        passwordHash: hashPassword("StrongPass#2026"),
      },
    });
    createdUserIds.push(user.id);

    const ctxA = makeCtx(user.id, tenantA.id, tenantA.slug);
    const ctxB = makeCtx(user.id, tenantB.id, tenantB.slug);

    const category = await createCategory(ctxA, { name: "Moinhos Industriais" });
    const unusedCategory = await createCategory(ctxA, { name: "Categoria Vazia" });

    const product = await createProduct(ctxA, {
      name: "Moinho de Martelos MH-100",
      categoryId: category.id,
      descriptionHtml: '<p>Equipamento robusto.</p><script>alert("xss")</script>',
      specifications: [{ label: "Estrutura", value: "Aço carbono", unit: "" }],
      status: ContentStatus.DRAFT,
    });
    expect(product.descriptionSanitized).toBe("<p>Equipamento robusto.</p>");

    // Deleting category linked to product must fail with CATEGORY_IN_USE
    await expect(deleteCategory(ctxA, category.id)).rejects.toThrow(AppDomainError);
    await expect(deleteCategory(ctxA, unusedCategory.id)).resolves.toEqual({
      deleted: true,
      id: unusedCategory.id,
    });

    // Draft product must not appear publicly
    await expect(getPublishedProducts(tenantA.id)).resolves.toHaveLength(0);

    // Attach valid image & PDF and reject non-PDF in documents
    const imgAsset = await prisma.mediaAsset.create({
      data: {
        tenantId: tenantA.id,
        storageKey: `${tenantA.id}/prod-img-${suffix}.jpg`,
        originalFilename: "mm100.jpg",
        mimeType: "image/jpeg",
        sizeBytes: 1000,
      },
    });
    const pdfAsset = await prisma.mediaAsset.create({
      data: {
        tenantId: tenantA.id,
        storageKey: `${tenantA.id}/prod-doc-${suffix}.pdf`,
        originalFilename: "ficha-mm100.pdf",
        mimeType: "application/pdf",
        sizeBytes: 2000,
      },
    });

    await expect(
      updateProduct(ctxA, product.id, {
        documents: [{ mediaAssetId: imgAsset.id, title: "Não é PDF", position: 0 }],
      }),
    ).rejects.toThrow(AppDomainError);

    await updateProduct(ctxA, product.id, {
      status: ContentStatus.PUBLISHED,
      images: [{ mediaAssetId: imgAsset.id, isPrimary: true, position: 0 }],
      documents: [{ mediaAssetId: pdfAsset.id, title: "Ficha Técnica", position: 0 }],
    });
    const publishedA = await getPublishedProductBySlug(tenantA.id, product.slug);
    expect(publishedA?.id).toBe(product.id);
    expect(publishedA?.images).toHaveLength(1);
    expect(publishedA?.documents).toHaveLength(1);

    await expect(getPublishedProductBySlug(tenantB.id, product.slug)).resolves.toBeNull();
    await expect(updateProduct(ctxB, product.id, { name: "Hijack" })).rejects.toThrow(
      AppDomainError,
    );
  });
});
