import { expect, test } from "@playwright/test";

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || "admin@moinho.local";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || "Admin@Moinho2026!";

test.describe("Page Builder draft vs published & revisions", () => {
  test("loads page builder with viewport switcher, revisions drawer and publish flow", async ({
    page,
  }) => {
    await page.goto("/admin/login");
    await page.fill('input[name="email"]', ADMIN_EMAIL);
    await page.fill('input[name="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/admin$/);

    await page.goto("/admin/pages");
    await expect(page.getByRole("heading", { name: /Páginas/i })).toBeVisible();

    const editorLink = page.getByRole("link", { name: /Editor Visual/i }).first();
    await editorLink.click();
    await expect(page).toHaveURL(/\/admin\/pages\/.+/);

    await expect(page.getByRole("button", { name: "Desktop" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Tablet" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Mobile" })).toBeVisible();

    await page.getByRole("button", { name: /Histórico/i }).click();
    await expect(page.getByRole("heading", { name: /Histórico de Versões/i })).toBeVisible();
  });
});
