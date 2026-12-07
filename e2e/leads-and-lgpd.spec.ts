import { expect, test } from "@playwright/test";

test.describe("Public Leads & LGPD consent (/moinhomaquinas)", () => {
  test("submits quote request with LGPD consent on /moinhomaquinas/contato", async ({ page }) => {
    await page.goto("/moinhomaquinas/contato");
    await expect(page.getByRole("heading", { name: /Vamos conversar/i })).toBeVisible();

    const uniqueEmail = `e2e-lead-${Date.now()}@moinho.test`;
    await page.fill("#lead-name", "Engenheiro E2E");
    await page.fill("#lead-email", uniqueEmail);
    await page.fill("#lead-phone", "(49) 99999-0000");
    await page.fill("#lead-company", "Indústria Teste E2E");
    await page.fill("#lead-message", "Solicitação automatizada de orçamento E2E.");
    await page.locator('input[type="checkbox"]').first().check();
    await page.click('button[type="submit"]');

    await expect(page.getByRole("status")).toBeVisible();
  });
});
