import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { listMediaAssets } from "@/modules/media/service";

describe("media service listing filters and tenant isolation", () => {
  const suffix = Date.now().toString();
  const createdTenantIds: string[] = [];

  afterAll(async () => {
    if (createdTenantIds.length > 0) {
      await prisma.tenant.deleteMany({ where: { id: { in: createdTenantIds } } });
    }
  });

  it("filters by image/pdf type and search term strictly within tenant scope", async () => {
    const [tenantA, tenantB] = await Promise.all([
      prisma.tenant.create({
        data: { name: "Media Tenant A", slug: `media-a-${suffix}` },
      }),
      prisma.tenant.create({
        data: { name: "Media Tenant B", slug: `media-b-${suffix}` },
      }),
    ]);
    createdTenantIds.push(tenantA.id, tenantB.id);

    await prisma.mediaAsset.createMany({
      data: [
        {
          tenantId: tenantA.id,
          storageKey: `${tenantA.id}/img-${suffix}.jpg`,
          originalFilename: "moinho-mm500.jpg",
          mimeType: "image/jpeg",
          sizeBytes: 12000,
          altText: "Moinho industrial em aço inox",
        },
        {
          tenantId: tenantA.id,
          storageKey: `${tenantA.id}/doc-${suffix}.pdf`,
          originalFilename: "ficha-tecnica-mm500.pdf",
          mimeType: "application/pdf",
          sizeBytes: 42000,
          altText: "Catálogo técnico PDF",
        },
        {
          tenantId: tenantB.id,
          storageKey: `${tenantB.id}/other-${suffix}.jpg`,
          originalFilename: "moinho-outro-tenant.jpg",
          mimeType: "image/jpeg",
          sizeBytes: 9000,
          altText: "Outro tenant",
        },
      ],
    });

    const images = await listMediaAssets(tenantA.id, { type: "image" });
    expect(images).toHaveLength(1);
    expect(images[0].originalFilename).toBe("moinho-mm500.jpg");

    const pdfs = await listMediaAssets(tenantA.id, { type: "pdf" });
    expect(pdfs).toHaveLength(1);
    expect(pdfs[0].originalFilename).toBe("ficha-tecnica-mm500.pdf");

    const searched = await listMediaAssets(tenantA.id, { search: "aço inox" });
    expect(searched).toHaveLength(1);
    expect(searched[0].originalFilename).toBe("moinho-mm500.jpg");

    const tenantBAll = await listMediaAssets(tenantB.id, { search: "moinho" });
    expect(tenantBAll).toHaveLength(1);
    expect(tenantBAll[0].originalFilename).toBe("moinho-outro-tenant.jpg");
  });
});
