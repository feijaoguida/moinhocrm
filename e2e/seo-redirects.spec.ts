import { expect, test } from "@playwright/test";

test.describe("SEO technical endpoints (SaaS root & /moinhomaquinas tenant)", () => {
  test("serves health, SaaS root robots/sitemap, and isolated /moinhomaquinas robots/sitemap", async ({
    request,
  }) => {
    const health = await request.get("/api/health");
    expect(health.status()).toBe(200);

    // SaaS platform root SEO
    const rootRobots = await request.get("/robots.txt");
    expect(rootRobots.status()).toBe(200);
    const rootRobotsText = await rootRobots.text();
    expect(rootRobotsText).toContain("Allow: /");
    expect(rootRobotsText).toContain("Disallow: /backoffice");
    expect(rootRobotsText).toContain("Sitemap:");

    const rootSitemap = await request.get("/sitemap.xml");
    expect(rootSitemap.status()).toBe(200);
    expect(await rootSitemap.text()).toContain("<urlset");

    // Tenant /moinhomaquinas SEO
    const tenantRobots = await request.get("/moinhomaquinas/robots.txt");
    expect(tenantRobots.status()).toBe(200);
    expect(await tenantRobots.text()).toContain("/moinhomaquinas/sitemap.xml");

    const tenantSitemap = await request.get("/moinhomaquinas/sitemap.xml");
    expect(tenantSitemap.status()).toBe(200);
    const tenantSitemapText = await tenantSitemap.text();
    expect(tenantSitemapText).toContain("<urlset");
    expect(tenantSitemapText).toContain("/moinhomaquinas");
  });
});
