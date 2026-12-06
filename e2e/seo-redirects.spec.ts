import { expect, test } from "@playwright/test";

test.describe("SEO technical endpoints", () => {
  test("serves robots.txt, sitemap.xml and health endpoint", async ({ request }) => {
    const health = await request.get("/api/health");
    expect(health.status()).toBe(200);

    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain("Sitemap:");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("<urlset");
  });
});
