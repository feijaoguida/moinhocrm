import { expect, test } from "@playwright/test";

const SUPER_ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || "admin@rkspace.local";
const SUPER_ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || "MC123456";

test.describe("Strict tenant admin & independent backoffice isolation", () => {
  test("blocks root /admin, allows Super Admin CRUD & support mode, and isolates tenant admins strictly by domain/slug", async ({
    page,
    context,
  }) => {
    test.setTimeout(90_000);
    const suffix = Date.now().toString(36);
    const slug1Initial = `emp1-${suffix}`;
    const slug1Renamed = `emp1-v2-${suffix}`;
    const slug2 = `emp2-${suffix}`;
    const email1 = `admin1-${suffix}@empresa1.test`;
    const email2 = `admin2-${suffix}@empresa2.test`;
    const editorEmail = `editor1-${suffix}@empresa1.test`;
    const pass = "TenantIso#2026!";

    // 1. Root /admin and /admin/login show neutral tenant-required guidance
    await page.goto("/admin");
    await expect(
      page.getByRole("heading", { name: /Selecione o endereço da sua empresa/i }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /Acesso Super Admin/i })).toBeVisible();

    await page.goto("/admin/login");
    await expect(
      page.getByRole("heading", { name: /Selecione o endereço da sua empresa/i }),
    ).toBeVisible();

    // 2. Super Admin logs into independent /backoffice (no tenant memberships required)
    await page.goto("/backoffice/login");
    await page.fill('input[name="email"]', SUPER_ADMIN_EMAIL);
    await page.fill('input[name="password"]', SUPER_ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/backoffice$/);

    // 3. Provision empresa1 and empresa2
    await page.goto("/backoffice/tenants");
    await page.fill('input[name="name"]', `Empresa 1 ${suffix}`);
    await page.fill('input[name="slug"]', slug1Initial);
    await page.fill('input[name="adminName"]', "Admin Empresa 1");
    await page.fill('input[name="adminEmail"]', email1);
    await page.fill('input[name="adminPassword"]', pass);
    await page.click('button[type="submit"]');
    await expect(
      page.getByText(new RegExp(`Tenant .*Empresa 1 ${suffix}.* provisionado`, "i")),
    ).toBeVisible();

    await page.fill('input[name="name"]', `Empresa 2 ${suffix}`);
    await page.fill('input[name="slug"]', slug2);
    await page.fill('input[name="adminName"]', "Admin Empresa 2");
    await page.fill('input[name="adminEmail"]', email2);
    await page.fill('input[name="adminPassword"]', pass);
    await page.click('button[type="submit"]');
    await expect(
      page.getByText(new RegExp(`Tenant .*Empresa 2 ${suffix}.* provisionado`, "i")),
    ).toBeVisible();

    // 4. Open empresa1 detail page in /backoffice/tenants/[id] and perform full CRUD
    await page
      .locator("tr", { hasText: slug1Initial })
      .getByRole("link", { name: /Detalhes/i })
      .click();
    await expect(page).toHaveURL(/\/backoffice\/tenants\/.+/);
    const tenant1Url = page.url();

    // Edit slug in Backoffice
    const settingsForm = page.locator("form", {
      has: page.getByRole("heading", { name: /Configurações SaaS/i }),
    });
    const slugInput = settingsForm.locator("input").nth(1);
    await slugInput.fill(slug1Renamed);
    await settingsForm.getByRole("button", { name: /Salvar Alterações/i }).click();
    await expect(page.getByText(/Configurações do tenant atualizadas/i)).toBeVisible();
    await expect(page.getByText(`Tenant /${slug1Renamed}`).first()).toBeVisible();

    // Create a user inside empresa1 from Backoffice, toggle status, and delete it
    const createUserForm = page.locator("form", {
      has: page.getByRole("button", { name: /\+ Adicionar Usuário/i }),
    });
    await createUserForm.locator('input[placeholder="Nome completo"]').fill("Editor Temporário");
    await createUserForm.locator('input[type="email"]').fill(editorEmail);
    await createUserForm.locator('input[type="password"]').fill("EditorPass#2026!");
    await createUserForm.getByRole("button", { name: /\+ Adicionar Usuário/i }).click();
    await expect(page.getByText("Usuário adicionado ao tenant.")).toBeVisible();
    await expect(page.getByText(editorEmail)).toBeVisible();

    const editorRow = page.locator("tr", { hasText: editorEmail });
    await editorRow.getByRole("button", { name: "Suspender" }).click();
    await expect(editorRow.getByText("SUSPENDED")).toBeVisible();

    page.once("dialog", (dialog) => dialog.accept());
    await editorRow.getByRole("button", { name: "Remover" }).click();
    await expect(page.getByText("Usuário removido do tenant.")).toBeVisible();
    await expect(page.getByText(editorEmail)).toHaveCount(0);

    // 5. Enter Support Mode from Backoffice -> lands in /<slug>/admin with banner, then exit back
    await page.getByRole("button", { name: /Acessar Admin em Modo Suporte/i }).click();
    await expect(page).toHaveURL(new RegExp(`/${slug1Renamed}/admin$`));
    await expect(page.getByText(/Modo Suporte Super Admin/i)).toBeVisible();

    await page.getByRole("button", { name: /Encerrar suporte e voltar ao Backoffice/i }).click();
    await expect(page).toHaveURL(new RegExp(tenant1Url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));

    // 6. Strict isolation: empresa1 admin logs into /<slug1>/admin/login
    await context.clearCookies();
    await page.goto(`/${slug1Renamed}/admin/login`);
    await page.fill('input[name="email"]', email1);
    await page.fill('input[name="password"]', pass);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(new RegExp(`/${slug1Renamed}/admin$`));

    // Must not show Tenants nav, Backoffice SaaS link, other tenants, or Super Admin
    await expect(page.getByRole("link", { name: "Tenants", exact: true })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Backoffice SaaS/i })).toHaveCount(0);

    await page.goto(`/${slug1Renamed}/admin/users`);
    await expect(page.getByText(email1)).toBeVisible();
    await expect(page.getByText(SUPER_ADMIN_EMAIL)).toHaveCount(0);
    await expect(page.getByText(email2)).toHaveCount(0);

    // Reusing empresa1 cookie on empresa2 /admin and API must be blocked
    const crossApiRes = await page.request.get(`/${slug2}/api/admin/pages`);
    expect(crossApiRes.status()).toBe(403);

    await page.goto(`/${slug2}/admin`);
    await expect(page).toHaveURL(new RegExp(`/${slug2}/admin/login`));

    // Logging in on empresa2 with empresa1 credentials or Super Admin credentials must fail
    await page.fill('input[name="email"]', email1);
    await page.fill('input[name="password"]', pass);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(new RegExp(`/${slug2}/admin/login`));
    await expect(page.getByText(/inválid|não possui vínculo/i)).toBeVisible();

    await page.fill('input[name="email"]', SUPER_ADMIN_EMAIL);
    await page.fill('input[name="password"]', SUPER_ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(new RegExp(`/${slug2}/admin/login`));
    await expect(page.getByText(/backoffice|inválid/i)).toBeVisible();

    // 7. Cleanup: Super Admin deletes both temporary tenants using confirmSlug Danger Zone
    await context.clearCookies();
    await page.goto("/backoffice/login");
    await page.fill('input[name="email"]', SUPER_ADMIN_EMAIL);
    await page.fill('input[name="password"]', SUPER_ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/backoffice$/);

    for (const slug of [slug1Renamed, slug2]) {
      await page.goto("/backoffice/tenants");
      await page
        .locator("tr", { hasText: slug })
        .getByRole("link", { name: /Detalhes/i })
        .click();
      await expect(page).toHaveURL(/\/backoffice\/tenants\/.+/);
      const dangerForm = page.locator("form", {
        has: page.getByRole("button", { name: /Excluir Tenant Permanentemente/i }),
      });
      await dangerForm.locator("input").fill(slug);
      await dangerForm.getByRole("button", { name: /Excluir Tenant Permanentemente/i }).click();
      await expect(page).toHaveURL(/\/backoffice\/tenants$/);
    }
  });
});
