import { expect, test } from "@playwright/test";
import { strToU8, zipSync } from "fflate";

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || "admin@rkspace.local";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || "MC123456";

const MINIMAL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

test.describe("Phase 16 — Platform Themes, Plans, Landing CMS, Error Logs & Site Importer", () => {
  test("manages global theme, plans CRUD, landing CMS, error logs, and ZIP site importer end-to-end", async ({
    page,
  }) => {
    const suffix = Date.now().toString(36);
    const customPlanKey = `e2eplan-${suffix}`;
    const customPlanName = `Plano E2E ${suffix}`;
    const importSlug = `e2e-imp-${suffix}`;
    let importedTenantId: string | null = null;
    let createdPlanId: string | null = null;

    // Auto-accept confirmation dialogs for delete/reset/recycle actions during test
    page.on("dialog", (dialog) => dialog.accept());

    // 1. Login as Super Admin at /backoffice/login
    await page.goto("/backoffice/login");
    await page.fill('input[name="email"]', ADMIN_EMAIL);
    await page.fill('input[name="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/backoffice$/);
    const origin = new URL(page.url()).origin;

    // 2. Global Platform Theme (/backoffice/settings) -> updates /backoffice & /
    await page.goto("/backoffice/settings");
    await expect(
      page.getByRole("heading", { name: /Identidade Global da Plataforma/i }),
    ).toBeVisible();

    const settingsRes = await page.request.patch("/api/backoffice/settings", {
      headers: { origin },
      data: {
        themeKey: "aqua-clean",
        themeTokens: { action: "#0D9488", primary: "#115E59" },
      },
    });
    expect(settingsRes.ok()).toBeTruthy();

    try {
      await page.goto("/");
      const landingStyle = await page
        .locator('[data-platform-landing="true"]')
        .getAttribute("style");
      expect(landingStyle).toContain("#0D9488");
    } finally {
      // Restore default RKSpace theme immediately so other specs stay clean
      await page.request.patch("/api/backoffice/settings", {
        headers: { origin },
        data: {
          brandName: "RKSpace",
          themeKey: "rkspace-saas",
          themeTokens: null,
        },
      });
    }

    // Verify theme isolation between RKSpace platform (/ & /backoffice) and tenant /admin logins
    await page.goto("/");
    const rkLandingStyle = await page
      .locator('[data-platform-landing="true"]')
      .getAttribute("style");
    expect(rkLandingStyle).toContain("#11182E");
    expect(rkLandingStyle).toContain("#2563EB");

    await page.goto("/moinhomaquinas/admin/login");
    const moinhoAdminTheme = await page
      .locator("[data-tenant-theme]")
      .getAttribute("data-tenant-theme");
    const moinhoAdminStyle = await page.locator("[data-tenant-theme]").getAttribute("style");
    expect(moinhoAdminTheme).toBe("industrial-default");
    expect(moinhoAdminStyle).toContain("#241F21");
    expect(moinhoAdminStyle).toContain("#F58321");

    await page.goto("/jcbebedouros/admin/login");
    const jcAdminTheme = await page
      .locator("[data-tenant-theme]")
      .getAttribute("data-tenant-theme");
    const jcAdminStyle = await page.locator("[data-tenant-theme]").getAttribute("style");
    expect(jcAdminTheme).toBe("aqua-clean");
    expect(jcAdminStyle).toContain("#0B2D6B");
    expect(jcAdminStyle).toContain("#005BC0");

    // 3. Plans CRUD (/backoffice/plans) -> reflected on / (#planos), starter blocked from delete
    await page.goto("/backoffice/plans");
    await page.fill('input[placeholder="ex: growth"]', customPlanKey);
    await page.fill('input[placeholder="Growth"]', customPlanName);
    await page.fill(
      'input[placeholder="Descrição comercial objetiva do formato"]',
      "Plano criado pelo E2E",
    );
    await page
      .fill('textarea[placeholder*="Page Builder"]', "Recurso E2E 1\nRecurso E2E 2")
      .catch(async () => {
        // Fallback: fill the textarea inside the form
        await page.locator("form textarea").first().fill("Recurso E2E 1\nRecurso E2E 2");
      });
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByText(/Novo plano criado com sucesso/i)).toBeVisible();

    // Verify new plan renders on / and clean up via API
    try {
      await page.goto("/");
      await expect(page.locator("#planos").getByText(customPlanName)).toBeVisible();

      const plansListRes = await page.request.get("/api/backoffice/plans");
      const plansJson = (await plansListRes.json()) as {
        plans: Array<{ id: string; key: string }>;
      };
      const starterPlan = plansJson.plans.find((p) => p.key === "starter");
      const customPlan = plansJson.plans.find((p) => p.key === customPlanKey);
      createdPlanId = customPlan?.id ?? null;

      if (starterPlan) {
        const delStarterRes = await page.request.delete(`/api/backoffice/plans/${starterPlan.id}`, {
          headers: { origin },
        });
        expect(delStarterRes.status()).toBe(409);
      }
    } finally {
      if (createdPlanId) {
        await page.request.delete(`/api/backoffice/plans/${createdPlanId}`, {
          headers: { origin },
        });
      }
    }

    // 4. SaaS Landing CMS (/backoffice/landing) -> edit & reset
    await page.goto("/backoffice/landing");
    const heroSubtitleInput = page.locator("section").nth(0).locator("textarea").first();
    const editedSubtitle = `Subtítulo editado E2E ${suffix} para validar CMS da raiz.`;
    await heroSubtitleInput.fill(editedSubtitle);
    await page.getByRole("button", { name: /Salvar e Publicar Landing Page/i }).click();
    await expect(page.getByText(/Landing page da plataforma atualizada/i)).toBeVisible();

    try {
      await page.goto("/");
      await expect(page.getByText(editedSubtitle)).toBeVisible();
    } finally {
      await page.goto("/backoffice/landing");
      const resetBtn = page.getByRole("button", { name: /Restaurar Padrões/i });
      if (await resetBtn.isEnabled()) {
        await resetBtn.click();
        await expect(page.getByText(/Textos padrão restaurados/i)).toBeVisible();
      }
    }

    // 5. Error Logs & Recycling (/backoffice/logs)
    await page.goto("/backoffice/logs");
    await expect(page.getByText(/Reciclagem & Retenção de Logs/i)).toBeVisible();
    await page.getByRole("button", { name: /Limpar resolvidos/i }).click();
    await expect(page.getByText(/Reciclagem concluída/i)).toBeVisible();

    // 6. Site Importer (/backoffice/importer) -> Docs tab + Scenario 1 Dry-Run & Execute
    await page.goto("/backoffice/importer");
    await page.getByRole("button", { name: /Guia do ZIP & Prompt para IA/i }).click();
    await expect(
      page.getByRole("button", { name: /Copiar Prompt Completo para IA/i }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Baixar `site-template\.json`/i })).toBeVisible();

    await page.getByRole("button", { name: /Cenário 1: ZIP Estruturado/i }).click();

    const importedHeadline = `Indústria Importada E2E ${suffix}`;
    const manifest = {
      schemaVersion: "1.0",
      tenant: {
        name: `Empresa Importada ${suffix}`,
        slug: importSlug,
        locale: "pt-BR",
        timezone: "America/Sao_Paulo",
        planKey: "starter",
        allowCustomDomains: true,
      },
      theme: {
        themeKey: "aqua-clean",
        themeTokens: {
          primary: "#0B2D6B",
          action: "#005BC0",
        },
      },
      siteSettings: {
        brandName: `Marca ${suffix}`,
        tagline: "Importada via ZIP E2E",
        logoPath: "assets/img/logo-claro.png",
        faviconPath: "assets/img/favicon.png",
      },
      menus: {
        header: [{ label: "Início", href: "/", openInNewTab: false }],
        footer: [{ label: "Início", href: "/", openInNewTab: false }],
      },
      categories: [],
      products: [],
      pages: [
        {
          title: "Página Inicial",
          slug: "home",
          status: "PUBLISHED",
          sections: [
            {
              type: "hero",
              variant: "split",
              isVisible: true,
              data: {
                sectionId: "inicio",
                eyebrow: "Importado E2E",
                headline: importedHeadline,
                subheadline: "Subtítulo importado via pacote estruturado.",
                imageUrl: "assets/img/hero.png",
                imageAlt: "Hero importado",
                primaryCta: { label: "Contato", href: "/#orcamento" },
              },
            },
          ],
        },
      ],
    };

    const zipBytes = zipSync({
      "site.json": strToU8(JSON.stringify(manifest, null, 2)),
      "assets/img/logo-claro.png": MINIMAL_PNG,
      "assets/img/favicon.png": MINIMAL_PNG,
      "assets/img/hero.png": MINIMAL_PNG,
    });

    try {
      await page
        .locator('input[type="file"]')
        .first()
        .setInputFiles({
          name: `site-${suffix}.zip`,
          mimeType: "application/zip",
          buffer: Buffer.from(zipBytes),
        });

      await page.getByRole("button", { name: /1\. Pré-visualizar \(Dry-Run\)/i }).click();
      await expect(page.getByText(/APROVADO PARA IMPORTAÇÃO/i)).toBeVisible();

      await page.getByRole("button", { name: /2\. Confirmar e Executar Importação/i }).click();
      await expect(
        page.getByText(new RegExp(`Importação concluída:.*${importSlug}`, "i")),
      ).toBeVisible();

      // Lookup tenant ID for clean deletion in finally
      const tenantsRes = await page.request.get(`/api/backoffice/tenants?search=${importSlug}`);
      const tenantsJson = (await tenantsRes.json()) as {
        tenants: Array<{ id: string; slug: string }>;
      };
      importedTenantId = tenantsJson.tenants.find((t) => t.slug === importSlug)?.id ?? null;

      await page.goto(`/${importSlug}`);
      await expect(page.getByRole("heading", { name: importedHeadline })).toBeVisible();
    } finally {
      if (importedTenantId) {
        await page.request.delete(`/api/backoffice/tenants/${importedTenantId}`, {
          headers: { origin },
          data: { confirmSlug: importSlug },
        });
      }
    }
  });
});
