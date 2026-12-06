import { expect, test } from "@playwright/test";

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || "admin@moinho.local";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || "Admin@Moinho2026!";

test.describe("Auth & RBAC navigation", () => {
  test("redirects unauthenticated users to /admin/login and allows admin login", async ({
    page,
  }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);

    await page.fill('input[name="email"]', ADMIN_EMAIL);
    await page.fill('input[name="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: /Dashboard/i })).toBeVisible();
    await expect(page.getByRole("link", { name: "Usuários", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Auditoria", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Domínios", exact: true })).toBeVisible();
  });
});
