import { expect, test } from "@playwright/test";

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || "admin@rkspace.local";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || "MC123456";

test.describe("SaaS Root Landing Page & /moinhomaquinas Migration Flow", () => {
  test("renders SaaS sales page at /, navigates to /moinhomaquinas showcase, redirects legacy /moinho, and captures SaaS lead into /backoffice/leads", async ({
    page,
    request,
  }) => {
    // 1. Root serves the RKSpace SaaS landing page
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Seu site profissional\. Com autonomia para evoluir\./i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Formatos preparados para acompanhar o crescimento/i }),
    ).toBeVisible();

    // 2. Legacy /moinho redirects permanently (308) to /moinhomaquinas
    const legacyResp = await request.get("/moinho", { maxRedirects: 0 });
    expect(legacyResp.status()).toBe(308);
    expect(legacyResp.headers()["location"]).toContain("/moinhomaquinas");

    // 3. Clicking live demo CTA opens /moinhomaquinas and preserves basePath on navigation
    await page.getByRole("link", { name: /Ver Demo ao Vivo/i }).click();
    await expect(page).toHaveURL(/\/moinhomaquinas$/);
    const equipamentosLink = page
      .getByRole("navigation", { name: "Navegação principal" })
      .getByRole("link", { name: "Equipamentos", exact: true });
    await expect(equipamentosLink).toBeVisible();

    await equipamentosLink.click();
    await expect(page).toHaveURL(/\/moinhomaquinas\/equipamentos$/);
    await expect(page.getByRole("heading", { name: /Catálogo de Equipamentos/i })).toBeVisible();

    // 4. Submit SaaS commercial demo lead at /
    const suffix = Date.now().toString(36);
    const companyName = `Indústria SaaS ${suffix}`;
    const leadEmail = `diretor-${suffix}@industria.test`;

    await page.goto("/");
    await page.fill("#saas-lead-name", "Diretor Comercial E2E");
    await page.fill("#saas-lead-email", leadEmail);
    await page.fill("#saas-lead-phone", "(49) 99999-2222");
    await page.fill("#saas-lead-company", companyName);
    await page.fill("#saas-lead-segment", "Máquinas Agrícolas");
    await page.selectOption("#saas-lead-plan", "professional");
    await page.fill(
      "#saas-lead-message",
      "Queremos agendar uma demonstração da RKSpace para nosso site e catálogo.",
    );
    await page.check("#saas-lead-consent");
    await page.click('button:has-text("Quero agendar minha demonstração")');

    await expect(page.getByRole("status")).toBeVisible();

    // 5. Super Admin sees the SaaS lead inside /backoffice/leads and can jump to prefilled tenant provisioning
    await page.goto("/backoffice/login");
    await page.fill('input[name="email"]', ADMIN_EMAIL);
    await page.fill('input[name="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/backoffice$/);

    await page.getByRole("link", { name: "Leads SaaS", exact: true }).click();
    await expect(page).toHaveURL(/\/backoffice\/leads$/);
    await expect(page.getByText(companyName)).toBeVisible();

    await page
      .locator("tr", { hasText: companyName })
      .getByRole("button", { name: "Abrir" })
      .click();
    await page.getByRole("link", { name: /\+ Provisionar Tenant/i }).click();
    await expect(page).toHaveURL(/\/backoffice\/tenants\?fromLead=/);
    await expect(page.locator('input[name="name"]')).toHaveValue(companyName);
    await expect(page.locator('input[name="adminEmail"]')).toHaveValue(leadEmail);
  });
});
