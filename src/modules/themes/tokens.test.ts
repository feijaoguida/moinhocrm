import { describe, expect, it } from "vitest";
import {
  buildThemeCssVars,
  DEFAULT_THEME_TOKENS,
  parseThemeTokens,
  resolveThemeTokens,
  themeTokensSchema,
} from "@/modules/themes/tokens";

describe("theme tokens validation and CSS variables", () => {
  it("accepts valid strict #RRGGBB hex colors and normalizes uppercase", () => {
    const parsed = themeTokensSchema.parse({
      primary: "#0b2d6b",
      action: "#005bc0",
      fontPreset: "clean-modern",
      radiusPreset: "rounded",
    });

    expect(parsed.primary).toBe("#0B2D6B");
    expect(parsed.action).toBe("#005BC0");
  });

  it("rejects CSS injection, invalid color names, and unknown keys", () => {
    expect(() =>
      themeTokensSchema.parse({
        primary: "red; background: url(https://evil.test)",
      }),
    ).toThrow();

    expect(() =>
      themeTokensSchema.parse({
        primary: "#FFF",
      }),
    ).toThrow();

    expect(() =>
      themeTokensSchema.parse({
        unknownProp: "#112233",
      }),
    ).toThrow();

    expect(parseThemeTokens({ primary: "javascript:alert(1)" })).toBeNull();
  });

  it("merges partial tokens with preset defaults and builds CSS vars", () => {
    const resolved = resolveThemeTokens("aqua-clean", {
      action: "#112233",
      radiusPreset: "pill",
    });

    expect(resolved.primary).toBe(DEFAULT_THEME_TOKENS["aqua-clean"].primary);
    expect(resolved.action).toBe("#112233");
    expect(resolved.radiusPreset).toBe("pill");

    const vars = buildThemeCssVars("industrial-default", {
      accent: "#FF5500",
    });
    expect(vars["--theme-primary"]).toBe("#241F21");
    expect(vars["--theme-accent"]).toBe("#FF5500");
    expect(vars["--theme-radius-md"]).toBe("4px");
  });

  it("provides official RKSpace SaaS palette, Sora + Inter typography, and gradient CSS vars", () => {
    const rk = DEFAULT_THEME_TOKENS["rkspace-saas"];
    expect(rk.primary).toBe("#11182E");
    expect(rk.action).toBe("#2563EB");
    expect(rk.accent).toBe("#6657E8");
    expect(rk.surfaceAlt).toBe("#F5F7FB");
    expect(rk.fontPreset).toBe("rkspace-geometric");

    const rkVars = buildThemeCssVars("rkspace-saas");
    expect(rkVars["--theme-primary"]).toBe("#11182E");
    expect(rkVars["--theme-action"]).toBe("#2563EB");
    expect(rkVars["--theme-cyan"]).toBe("#22C6D8");
    expect(rkVars["--theme-gradient"]).toContain("#2563EB");
    expect(rkVars["--theme-gradient"]).toContain("#6657E8");
    expect(rkVars["--font-display"]).toContain("--font-sora");
    expect(rkVars["--font-sans"]).toContain("--font-inter");
  });
});
