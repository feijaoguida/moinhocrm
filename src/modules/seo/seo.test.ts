import { describe, expect, it } from "vitest";
import { buildProductJsonLd, serializeJsonLd } from "@/modules/seo/json-ld";
import { buildPageMetadata } from "@/modules/seo/metadata";
import { buildRobotsTxt } from "@/modules/seo/robots";

describe("SEO builders (robots, json-ld, metadata)", () => {
  it("configures OAI-SearchBot and GPTBot independently in robots.txt", () => {
    const robots = buildRobotsTxt({
      baseOrigin: "https://moinhomaquinas.com.br",
      allowSearchIndexing: true,
      allowOaiSearchBot: true,
      allowGptBot: false,
    });

    expect(robots).toContain("User-agent: *\nAllow: /");
    expect(robots).toContain("Disallow: /admin");
    expect(robots).toContain("Disallow: /preview");
    expect(robots).toContain("User-agent: OAI-SearchBot\nAllow: /");
    expect(robots).toContain("User-agent: GPTBot\nDisallow: /");
    expect(robots).toContain("Sitemap: https://moinhomaquinas.com.br/sitemap.xml");
  });

  it("builds factual Product JSON-LD without inventing offers or ratings and escapes <", () => {
    const ld = buildProductJsonLd({
      name: "Moinho <Industrial>",
      url: "https://moinhomaquinas.com.br/equipamentos/moinho",
      brandName: "Moinho Máquinas",
    });

    expect("offers" in ld).toBe(false);
    expect("aggregateRating" in ld).toBe(false);

    const serialized = serializeJsonLd(ld);
    expect(serialized).not.toContain("<");
    expect(serialized).toContain("\\u003cIndustrial>");
  });

  it("builds Next.js metadata with canonical and robots directives", () => {
    const meta = buildPageMetadata({
      baseOrigin: "https://moinhomaquinas.com.br",
      path: "/equipamentos",
      title: "Equipamentos",
      description: "Linha industrial",
      robotsIndex: false,
      robotsFollow: true,
    });

    expect(meta.alternates?.canonical).toBe("https://moinhomaquinas.com.br/equipamentos");
    expect(meta.robots).toEqual({ index: false, follow: true });
  });
});
