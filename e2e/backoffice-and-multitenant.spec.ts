import { expect, test } from "@playwright/test";

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || "admin@rkspace.local";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || "MC123456";

test.describe("Backoffice Super Admin & Hybrid Multi-Tenant Flow", () => {
  test("Super Admin provisions a new tenant, public path route renders isolated site, and tenant admin logs in", async ({
    page,
    context,
  }) => {
    const suffix = Date.now().toString(36);
    const tenantName = `Empresa E2E ${suffix}`;
    const tenantSlug = `e2e-${suffix}`;
    const clientEmail = `gestor-${suffix}@empresa.test`;
    const clientPassword = "TenantPass#2026!";

    // 1. Unauthenticated access to /backoffice redirects to /backoffice/login
    await page.goto("/backoffice");
    await expect(page).toHaveURL(/\/backoffice\/login/);

    // 2. Super Admin logs into /backoffice
    await page.fill('input[name="email"]', ADMIN_EMAIL);
    await page.fill('input[name="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/\/backoffice$/);
    await expect(page.getByRole("heading", { name: /Visão Geral SaaS/i })).toBeVisible();

    // 3. Provision a new tenant with starter home & initial admin user
    await page.getByRole("link", { name: /\+ Provisionar Novo Tenant/i }).click();
    await expect(page).toHaveURL(/\/backoffice\/tenants$/);

    await page.fill('input[name="name"]', tenantName);
    await page.fill('input[name="slug"]', tenantSlug);
    await page.fill('input[name="adminName"]', "Gestor E2E");
    await page.fill('input[name="adminEmail"]', clientEmail);
    await page.fill('input[name="adminPassword"]', clientPassword);
    await page.click('button[type="submit"]');

    await expect(
      page.getByText(new RegExp(`Tenant .*${tenantName}.* provisionado`, "i")),
    ).toBeVisible();

    // 4. Public path route /<slug> renders isolated tenant site and preserves basePath navigation
    await page.goto(`/${tenantSlug}`);
    await expect(page.getByRole("heading", { name: tenantName })).toBeVisible();

    await page.getByRole("link", { name: "Equipamentos" }).first().click();
    await expect(page).toHaveURL(new RegExp(`/${tenantSlug}/equipamentos$`));
    await expect(
      page.getByRole("heading", { name: /Catálogo de Equipamentos Industriais/i }),
    ).toBeVisible();

    // 5. Clear session and log in as the newly provisioned tenant admin in /<slug>/admin/login
    await context.clearCookies();
    await page.goto(`/${tenantSlug}/admin/login`);
    await page.fill('input[name="email"]', clientEmail);
    await page.fill('input[name="password"]', clientPassword);
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(new RegExp(`/${tenantSlug}/admin$`));
    await expect(page.getByText(tenantSlug, { exact: true }).first()).toBeVisible();
  });
});
