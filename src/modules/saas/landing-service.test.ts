import { describe, expect, it } from "vitest";
import {
  getDefaultSaasLandingContent,
  landingContentSchema,
  resolveSaasLandingContent,
} from "./landing-service";

describe("saas landing-service", () => {
  it("provides valid factory defaults matching landingContentSchema", () => {
    const defaults = getDefaultSaasLandingContent();
    const parsed = landingContentSchema.safeParse(defaults);
    expect(parsed.success).toBe(true);
    expect(defaults.hero.title).toContain("Seu site industrial e catálogo técnico");
    expect(defaults.plansSection.title).toContain("Planos estruturados sob consulta");
  });

  it("falls back safely to defaults when stored JSON is null or malformed", () => {
    expect(resolveSaasLandingContent(null).hero.title).toContain("Seu site industrial");
    expect(
      resolveSaasLandingContent({ hero: { title: "x" } }).featuresSection.items.length,
    ).toBeGreaterThan(0);
  });

  it("rejects unsafe javascript: links in hero or showcase CTAs", () => {
    const defaults = getDefaultSaasLandingContent();
    const invalid = {
      ...defaults,
      hero: {
        ...defaults.hero,
        secondaryCtaHref: "javascript:alert(1)",
      },
    };
    const parsed = landingContentSchema.safeParse(invalid);
    expect(parsed.success).toBe(false);
  });
});
