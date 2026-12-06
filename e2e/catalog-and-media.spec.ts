import { expect, test } from "@playwright/test";

test.describe("Public Catalog, Projects & Media", () => {
  test("renders public catalog, equipment details and project case details", async ({ page }) => {
    await page.goto("/equipamentos");
    await expect(page.getByRole("heading", { name: /Catálogo de Equipamentos/i })).toBeVisible();

    const firstEquipmentLink = page.locator('a[href^="/equipamentos/"]').first();
    if ((await firstEquipmentLink.count()) > 0) {
      await firstEquipmentLink.click();
      await expect(page).toHaveURL(/\/equipamentos\/.+/);
    }

    await page.goto("/projetos");
    await expect(page.getByRole("heading", { name: /Projetos e instalações/i })).toBeVisible();

    const firstProjectLink = page.locator('a[href^="/projetos/"]').first();
    if ((await firstProjectLink.count()) > 0) {
      await firstProjectLink.click();
      await expect(page).toHaveURL(/\/projetos\/.+/);
    }
  });
});
