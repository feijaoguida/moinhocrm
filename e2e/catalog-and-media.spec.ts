import { expect, test } from "@playwright/test";

test.describe("Public Catalog, Projects & Media (/moinhomaquinas)", () => {
  test("renders public catalog, equipment details and project case details under /moinhomaquinas", async ({
    page,
  }) => {
    await page.goto("/moinhomaquinas/equipamentos");
    await expect(page.getByRole("heading", { name: /Catálogo de Equipamentos/i })).toBeVisible();

    const firstEquipmentLink = page.locator('a[href^="/moinhomaquinas/equipamentos/"]').first();
    if ((await firstEquipmentLink.count()) > 0) {
      await firstEquipmentLink.click();
      await expect(page).toHaveURL(/\/moinhomaquinas\/equipamentos\/.+/);
    }

    await page.goto("/moinhomaquinas/projetos");
    await expect(page.getByRole("heading", { name: /Projetos e instalações/i })).toBeVisible();

    const firstProjectLink = page.locator('a[href^="/moinhomaquinas/projetos/"]').first();
    if ((await firstProjectLink.count()) > 0) {
      await firstProjectLink.click();
      await expect(page).toHaveURL(/\/moinhomaquinas\/projetos\/.+/);
    }
  });
});
