import { zipSync, strToU8 } from "fflate";
import { describe, expect, it } from "vitest";
import { convertHtmlZipToManifestDraft } from "@/modules/importer/html-converter";
import { sitePackageManifestSchema, validateManifestSections } from "@/modules/importer/manifest";

const MINIMAL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

describe("HTML ZIP static converter (Scenario 2)", () => {
  it("converts a static HTML/CSS/images zip safely without code execution into a valid manifest draft", () => {
    const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <title>Alpha Bombas | Equipamentos Industriais</title>
  <meta name="description" content="Bombas industriais de alta vazão para saneamento e indústria." />
</head>
<body>
  <header>
    <nav>
      <a href="index.html">Início</a>
      <a href="produtos.html">Produtos</a>
      <a href="#orcamento">Orçamento</a>
    </nav>
  </header>
  <main>
    <h1>Soluções Industriais em Bombeamento</h1>
    <p>Projetamos e fabricamos sistemas hidráulicos para operação contínua 24 horas por dia.</p>
    <img src="images/hero.png" alt="Bomba industrial" />
    <a href="https://wa.me/5511999998888">WhatsApp</a>
  </main>
</body>
</html>`;

    const css = `:root { --primary: #0B2D6B; --action: #005BC0; --accent: #25B8E8; }`;
    const catalogJson = JSON.stringify([
      { name: "Bomba Centrífuga BC-100", description: "Alta eficiência energética." },
    ]);

    const zipBytes = zipSync({
      "index.html": strToU8(html),
      "styles.css": strToU8(css),
      "data/catalog.json": strToU8(catalogJson),
      "images/hero.png": MINIMAL_PNG,
    });

    const converted = convertHtmlZipToManifestDraft(zipBytes);
    expect(converted.report.detectedColors).toContain("#0B2D6B");
    expect(converted.report.detectedProductsCount).toBe(1);
    expect(converted.assetsFound).toContain("images/hero.png");
    expect(converted.draftManifest.tenant.slug).toBe("alpha-bombas");
    expect(converted.draftManifest.siteSettings.whatsappNumber).toBe("5511999998888");
    expect(converted.draftManifest.theme.themeTokens?.primary).toBe("#0B2D6B");

    const schemaResult = sitePackageManifestSchema.safeParse(converted.draftManifest);
    expect(schemaResult.success).toBe(true);
    expect(validateManifestSections(converted.draftManifest)).toEqual([]);
  });
});
