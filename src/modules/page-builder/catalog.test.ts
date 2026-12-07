import { describe, expect, it } from "vitest";
import { AppDomainError } from "@/lib/http/route-errors";
import {
  SECTION_CATALOG,
  SECTION_TYPES,
  validateSectionInput,
} from "@/modules/page-builder/catalog";

describe("page builder section catalog", () => {
  it("validates default data for all 17 registered section types", () => {
    expect(SECTION_TYPES).toHaveLength(17);

    for (const type of SECTION_TYPES) {
      const result = validateSectionInput({ type });
      expect(result.type).toBe(type);
      expect(result.schemaVersion).toBe(SECTION_CATALOG[type].schemaVersion);
      expect(result.variant).toBe("default");
    }
  });

  it("validates segments_showcase and quote_form variants", () => {
    const segs = validateSectionInput({
      type: "segments_showcase",
      variant: "tabs",
      data: {
        heading: "Segmentos",
        items: [
          {
            key: "escolas",
            label: "Escolas",
            title: "Bebedouros para Escolas",
            summary: "Atendimento para pátios e corredores.",
          },
        ],
      },
    });
    expect(segs.variant).toBe("tabs");

    const quote = validateSectionInput({
      type: "quote_form",
      variant: "home",
      data: {
        sectionId: "orcamento",
        heading: "Solicite orçamento",
        submitLabel: "Enviar",
      },
    });
    expect(quote.variant).toBe("home");
  });

  it("rejects unregistered section types and unsupported variants", () => {
    expect(() => validateSectionInput({ type: "custom_js_widget" })).toThrow(AppDomainError);
    expect(() => validateSectionInput({ type: "hero", variant: "hacked" })).toThrow(AppDomainError);
  });

  it("rejects unsafe hrefs and sanitizes rich_text HTML", () => {
    expect(() =>
      validateSectionInput({
        type: "cta",
        data: {
          heading: "Contato",
          primaryCta: { label: "Clique", href: "javascript:alert(1)" },
        },
      }),
    ).toThrow(AppDomainError);

    const sanitized = validateSectionInput({
      type: "rich_text",
      data: {
        bodyHtml:
          '<p>Texto válido</p><script>alert(1)</script><iframe src="https://evil.test"></iframe>',
      },
    });
    expect(sanitized.data.bodyHtml).toBe("<p>Texto válido</p>");
  });
});
