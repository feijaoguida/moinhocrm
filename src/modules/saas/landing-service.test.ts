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
    expect(defaults.hero.title).toContain("Seu site profissional. Com autonomia para evoluir.");
    expect(defaults.featuresSection.items).toHaveLength(7);
    expect(defaults.howItWorksSection.steps).toHaveLength(4);
    expect(defaults.plansSection.title).toContain(
      "Formatos preparados para acompanhar o crescimento",
    );
  });

  it("falls back safely to defaults when stored JSON is null or malformed", () => {
    expect(resolveSaasLandingContent(null).hero.title).toContain("Seu site profissional");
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
