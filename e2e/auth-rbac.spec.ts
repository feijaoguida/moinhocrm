import { expect, test } from "@playwright/test";

const TENANT_ADMIN_EMAIL = process.env.E2E_TENANT_ADMIN_EMAIL || "admin@moinhomaquinas.com.br";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || "MC123456";

test.describe("Auth & RBAC navigation", () => {
  test("redirects unauthenticated users to /<slug>/admin/login and isolates admin navigation", async ({
    page,
  }) => {
    await page.goto("/moinhomaquinas/admin");
    await expect(page).toHaveURL(/\/moinhomaquinas\/admin\/login/);

    await page.fill('input[name="email"]', TENANT_ADMIN_EMAIL);
    await page.fill('input[name="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/\/moinhomaquinas\/admin$/);
    await expect(page.getByRole("heading", { name: /Dashboard/i })).toBeVisible();
    await expect(page.getByRole("link", { name: "Usuários", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Auditoria", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Domínios", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Tenants", exact: true })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Backoffice SaaS/i })).toHaveCount(0);
  });
});
