import { describe, expect, it } from "vitest";
import { isReservedPageSlug, normalizeSlug } from "@/lib/validation/slug";

describe("slug utilities", () => {
  it("normalizes Portuguese diacritics and punctuation into kebab-case", () => {
    expect(normalizeSlug("  Fábricas & Soluções Industriais! ")).toBe(
      "fabricas-solucoes-industriais",
    );
    expect(normalizeSlug("/equipamentos/moinho-01/")).toBe("equipamentos-moinho-01");
  });

  it("identifies reserved system slugs", () => {
    expect(isReservedPageSlug("admin")).toBe(true);
    expect(isReservedPageSlug("API")).toBe(true);
    expect(isReservedPageSlug("sitemap.xml")).toBe(true);
    expect(isReservedPageSlug("empresa")).toBe(false);
  });
});
