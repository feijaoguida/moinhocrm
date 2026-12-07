import { describe, expect, it } from "vitest";
import {
  buildSaasRootMetadata,
  buildSaasRootRobotsTxt,
  buildSaasRootSitemapXml,
  SAAS_BRAND_NAME,
} from "@/modules/saas/seo";

describe("SaaS root SEO helpers", () => {
  it("builds indexable metadata, robots.txt, and sitemap.xml for the SaaS platform root", () => {
    const origin = "https://rkspace.vercel.app";

    const metadata = buildSaasRootMetadata(origin);
    expect(SAAS_BRAND_NAME).toBe("RKSpace");
    expect(String(metadata.title)).toContain(SAAS_BRAND_NAME);
    expect(metadata.alternates?.canonical).toBe(`${origin}/`);
    expect(metadata.icons).toEqual({ icon: "/brand/rkspace-icon.svg" });

    const robots = buildSaasRootRobotsTxt(origin);
    expect(robots).toContain("Allow: /");
    expect(robots).toContain("Disallow: /admin");
    expect(robots).toContain("Disallow: /backoffice");
    expect(robots).toContain(`Sitemap: ${origin}/sitemap.xml`);

    const sitemap = buildSaasRootSitemapXml(origin);
    expect(sitemap).toContain("<urlset");
    expect(sitemap).toContain(`<loc>${origin}/</loc>`);
  });
});
