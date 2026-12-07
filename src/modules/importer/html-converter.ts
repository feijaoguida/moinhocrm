import { ContentStatus } from "@prisma/client";
import { normalizeSlug } from "@/lib/validation/slug";
import { type SitePackageManifest, sitePackageManifestSchema } from "@/modules/importer/manifest";
import { extractSafeZipEntries } from "@/modules/importer/zip-security";

export interface HtmlCompatibilityReport {
  score: number;
  detectedPages: string[];
  detectedColors: string[];
  detectedAssets: string[];
  detectedProductsCount: number;
  warnings: string[];
  unmappedFiles: string[];
}

export interface HtmlConversionResult {
  draftManifest: SitePackageManifest;
  report: HtmlCompatibilityReport;
  assetsFound: string[];
}

const IMAGE_EXT_REGEX = /\.(?:jpg|jpeg|png|webp|pdf)$/i;

function decodeText(bytes: Uint8Array): string {
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

function stripTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function extractFirstMatch(text: string, regex: RegExp): string | null {
  const m = text.match(regex);
  return m?.[1] ? stripTags(m[1]) : null;
}

function normalizeHtmlHref(rawHref: string): string {
  const trimmed = rawHref.trim();
  if (!trimmed || trimmed.startsWith("javascript:")) return "/";
  if (trimmed.startsWith("#") || /^https?:\/\//i.test(trimmed)) return trimmed;
  const noDot = trimmed.replace(/^\.\//, "");
  if (noDot === "index.html" || noDot === "/index.html" || noDot === "/") return "/";
  if (noDot.endsWith(".html")) {
    const clean = noDot.replace(/\.html$/i, "").replace(/^\/+/, "");
    return `/${clean || ""}`;
  }
  return noDot.startsWith("/") ? noDot : `/${noDot}`;
}

function resolveZipAssetPath(rawSrc: string, zipKeys: Set<string>): string | null {
  const cleaned = rawSrc.trim().replace(/^\.\//, "").replace(/^\/+/, "");
  if (!cleaned) return null;
  if (zipKeys.has(cleaned) && IMAGE_EXT_REGEX.test(cleaned)) {
    return cleaned;
  }
  const basename = cleaned.split("/").pop();
  if (basename) {
    for (const key of zipKeys) {
      if (key.endsWith(`/${basename}`) || key === basename) {
        if (IMAGE_EXT_REGEX.test(key)) return key;
      }
    }
  }
  return null;
}

function extractHexColors(cssAndConfigTexts: string[]): string[] {
  const freq = new Map<string, number>();
  for (const txt of cssAndConfigTexts) {
    const matches = txt.match(/#[0-9a-fA-F]{6}\b/g) ?? [];
    for (const hex of matches) {
      const upper = hex.toUpperCase();
      freq.set(upper, (freq.get(upper) ?? 0) + 1);
    }
  }
  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([hex]) => hex)
    .slice(0, 12);
}

function pickDistinctThemeColors(hexes: string[]): {
  primary?: string;
  action?: string;
  accent?: string;
} {
  const nonExtreme = hexes.filter(
    (h) => h !== "#FFFFFF" && h !== "#000000" && h !== "#F8FAFC" && h !== "#F2F3F4",
  );
  if (nonExtreme.length === 0) return {};
  return {
    primary: nonExtreme[0],
    action: nonExtreme[1] ?? nonExtreme[0],
    accent: nonExtreme[2] ?? nonExtreme[1] ?? nonExtreme[0],
  };
}

function extractSafeCatalogProducts(entries: Map<string, Uint8Array>): Array<{
  name: string;
  slug: string;
  summary: string;
}> {
  const products: Array<{ name: string; slug: string; summary: string }> = [];
  for (const [path, bytes] of entries.entries()) {
    if (!/\.(json|js)$/i.test(path) || path.includes("tailwind")) continue;
    const content = decodeText(bytes);
    // Look for a pure JSON array block containing "name" or "title"
    const startIdx = content.indexOf("[");
    const endIdx = content.lastIndexOf("]");
    if (startIdx < 0 || endIdx <= startIdx) continue;
    const candidate = content.slice(startIdx, endIdx + 1);
    try {
      const parsed = JSON.parse(candidate) as unknown;
      if (!Array.isArray(parsed)) continue;
      for (const item of parsed.slice(0, 40)) {
        if (!item || typeof item !== "object") continue;
        const rec = item as Record<string, unknown>;
        const nameRaw =
          typeof rec.name === "string"
            ? rec.name
            : typeof rec.title === "string"
              ? rec.title
              : typeof rec.nome === "string"
                ? rec.nome
                : null;
        if (!nameRaw || nameRaw.trim().length < 2) continue;
        const summaryRaw =
          typeof rec.summary === "string"
            ? rec.summary
            : typeof rec.description === "string"
              ? rec.description
              : typeof rec.descricao === "string"
                ? rec.descricao
                : "Equipamento técnico importado do catálogo estático.";
        const slug = normalizeSlug(nameRaw) || `item-${products.length + 1}`;
        products.push({
          name: nameRaw.trim().slice(0, 140),
          slug,
          summary: summaryRaw.trim().slice(0, 450),
        });
      }
    } catch {
      // JS files with non-JSON syntax are skipped safely (no eval!)
    }
  }
  return products;
}

/**
 * Safely analyzes a static HTML/Tailwind/CSS .zip bundle without executing any JS
 * and converts it into an editable SitePackageManifest v1.0 draft + compatibility report.
 */
export function convertHtmlZipToManifestDraft(
  zipBuffer: Uint8Array,
  overrides?: { tenantName?: string; tenantSlug?: string },
): HtmlConversionResult {
  const entries = extractSafeZipEntries(zipBuffer);
  const zipKeys = new Set(entries.keys());
  const warnings: string[] = [];

  const htmlEntries = Array.from(entries.entries())
    .filter(([path]) => /\.html?$/i.test(path))
    .sort(([a], [b]) => {
      if (a.toLowerCase() === "index.html") return -1;
      if (b.toLowerCase() === "index.html") return 1;
      return a.localeCompare(b);
    });

  if (htmlEntries.length === 0) {
    warnings.push(
      "Nenhum arquivo .html encontrado no pacote. Foi gerado um manifesto base para preenchimento.",
    );
  }

  const assetFiles = Array.from(entries.keys()).filter((p) => IMAGE_EXT_REGEX.test(p));
  const svgFiles = Array.from(entries.keys()).filter((p) => /\.svg$/i.test(p));
  if (svgFiles.length > 0) {
    warnings.push(
      `${svgFiles.length} arquivo(s) .svg detectado(s) (${svgFiles.slice(0, 3).join(", ")}). Use PNG/WEBP/JPG nas seções visuais.`,
    );
  }

  const styleTexts: string[] = [];
  for (const [path, bytes] of entries.entries()) {
    if (/\.(css)$/i.test(path) || /tailwind.*config.*\.js$/i.test(path)) {
      styleTexts.push(decodeText(bytes));
    }
  }
  const detectedColors = extractHexColors(styleTexts);
  const themeColors = pickDistinctThemeColors(detectedColors);

  const indexEntry = htmlEntries[0];
  const indexHtml = indexEntry ? decodeText(indexEntry[1]) : "";
  const titleFromHtml =
    extractFirstMatch(indexHtml, /<title[^>]*>([\s\S]*?)<\/title>/i) ?? "Site Importado";
  const brandCandidate =
    overrides?.tenantName?.trim() ||
    titleFromHtml.split(/[|\-—·]/)[0]?.trim() ||
    "Empresa Importada";
  const tenantSlug = normalizeSlug(overrides?.tenantSlug || brandCandidate) || "site-importado";

  const metaDescription =
    indexHtml.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)?.[1] ??
    null;

  const h1Headline =
    extractFirstMatch(indexHtml, /<h1[^>]*>([\s\S]*?)<\/h1>/i) ??
    `${brandCandidate} — Soluções Técnicas B2B`;
  const firstParagraph =
    extractFirstMatch(indexHtml, /<p[^>]*>([\s\S]*?)<\/p>/i) ??
    metaDescription ??
    "Conteúdo extraído da página estática. Revise textos e imagens antes de publicar.";

  const mailtoMatch = indexHtml.match(/href=["']mailto:([^"'?]+)/i)?.[1] ?? null;
  const waMatch = indexHtml.match(/wa\.me\/(\d{10,15})/i)?.[1] ?? null;

  // Header links from first <nav> or <header>
  const navBlock =
    indexHtml.match(/<nav[^>]*>([\s\S]*?)<\/nav>/i)?.[1] ??
    indexHtml.match(/<header[^>]*>([\s\S]*?)<\/header>/i)?.[1] ??
    "";
  const navLinks: Array<{ label: string; href: string; openInNewTab: boolean }> = [];
  const seenHrefs = new Set<string>();
  const linkRegex = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  for (const match of navBlock.matchAll(linkRegex)) {
    const href = normalizeHtmlHref(match[1] ?? "");
    const label = stripTags(match[2] ?? "").slice(0, 50);
    if (!label || label.length < 2 || seenHrefs.has(href)) continue;
    seenHrefs.add(href);
    navLinks.push({ label, href, openInNewTab: false });
    if (navLinks.length >= 6) break;
  }
  if (navLinks.length === 0) {
    navLinks.push(
      { label: "Início", href: "/", openInNewTab: false },
      { label: "Orçamento", href: "/#orcamento", openInNewTab: false },
    );
  }

  // First raster image candidate for hero
  const imgMatches = Array.from(indexHtml.matchAll(/<img[^>]+src=["']([^"']+)["']/gi));
  const resolvedImages: string[] = [];
  for (const m of imgMatches) {
    const resolved = resolveZipAssetPath(m[1] ?? "", zipKeys);
    if (resolved && !resolvedImages.includes(resolved)) {
      resolvedImages.push(resolved);
    }
  }
  const heroImagePath = resolvedImages[0] ?? assetFiles[0] ?? null;

  const detectedProducts = extractSafeCatalogProducts(entries);

  const pages: SitePackageManifest["pages"] = [];
  for (const [htmlPath, bytes] of htmlEntries.slice(0, 12)) {
    const rawHtml = decodeText(bytes);
    const isHome = htmlPath.toLowerCase() === "index.html";
    const baseName = htmlPath.replace(/\.html?$/i, "");
    const pageSlug = isHome ? "home" : normalizeSlug(baseName) || "pagina";
    const pageTitle =
      extractFirstMatch(rawHtml, /<title[^>]*>([\s\S]*?)<\/title>/i) ||
      (isHome ? "Página Inicial" : baseName);
    const pageH1 = extractFirstMatch(rawHtml, /<h1[^>]*>([\s\S]*?)<\/h1>/i) || pageTitle;
    const paragraphs = Array.from(rawHtml.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi))
      .map((m) => stripTags(m[1] ?? ""))
      .filter((t) => t.length > 20)
      .slice(0, 4);

    const sections: SitePackageManifest["pages"][number]["sections"] = [
      {
        type: "hero",
        variant: heroImagePath && isHome ? "split" : "default",
        isVisible: true,
        data: {
          sectionId: isHome ? "inicio" : pageSlug,
          eyebrow: brandCandidate,
          headline: isHome ? h1Headline.slice(0, 160) : pageH1.slice(0, 160),
          subheadline: (isHome ? firstParagraph : paragraphs[0] || metaDescription || "").slice(
            0,
            400,
          ),
          ...(heroImagePath && isHome ? { imageUrl: heroImagePath, imageAlt: brandCandidate } : {}),
          primaryCta: { label: "Solicitar orçamento", href: "/#orcamento" },
        },
      },
    ];

    if (paragraphs.length > 0) {
      sections.push({
        type: "rich_text",
        variant: "default",
        isVisible: true,
        data: {
          heading: pageTitle.slice(0, 120),
          bodyHtml: paragraphs.map((p) => `<p>${p.slice(0, 600)}</p>`).join(""),
        },
      });
    }

    if (isHome && detectedProducts.length > 0) {
      sections.push({
        type: "products_grid",
        variant: "interactive_catalog",
        isVisible: true,
        data: {
          sectionId: "produtos",
          heading: "Produtos & Soluções",
          subheading: "Catálogo detectado automaticamente — revise especificações.",
          maxItems: 12,
        },
      });
    }

    if (isHome || pageSlug.includes("contato")) {
      sections.push({
        type: "quote_form",
        variant: isHome ? "home" : "contact",
        isVisible: true,
        data: {
          sectionId: "orcamento",
          heading: "Solicite um orçamento",
          description: "Preencha os campos para atendimento comercial.",
          submitLabel: "Enviar solicitação",
          source: isHome ? "home-quote" : "contact-quote",
        },
      });
    }

    pages.push({
      title: pageTitle.slice(0, 140),
      slug: pageSlug,
      summary: metaDescription ? metaDescription.slice(0, 450) : null,
      templateKey: isHome ? "industrial-landing" : "default",
      status: ContentStatus.PUBLISHED,
      seoTitle: pageTitle.slice(0, 150),
      seoDescription: metaDescription ? metaDescription.slice(0, 300) : null,
      sections,
    });
  }

  if (pages.length === 0) {
    pages.push({
      title: "Página Inicial",
      slug: "home",
      summary: null,
      templateKey: "default",
      status: ContentStatus.PUBLISHED,
      seoTitle: brandCandidate,
      seoDescription: null,
      sections: [
        {
          type: "hero",
          variant: "default",
          isVisible: true,
          data: {
            sectionId: "inicio",
            headline: brandCandidate,
            subheadline: "Revise os textos e publique.",
            primaryCta: { label: "Contato", href: "/#orcamento" },
          },
        },
      ],
    });
  }

  const candidateManifest: SitePackageManifest = {
    schemaVersion: "1.0",
    tenant: {
      name: brandCandidate.slice(0, 100),
      slug: tenantSlug,
      locale: "pt-BR",
      timezone: "America/Sao_Paulo",
      planKey: "starter",
      allowCustomDomains: true,
    },
    theme: {
      themeKey: themeColors.primary ? "aqua-clean" : "industrial-default",
      ...(Object.keys(themeColors).length > 0
        ? {
            themeTokens: {
              ...themeColors,
              fontPreset: "clean-modern",
              radiusPreset: "rounded",
            },
          }
        : {}),
    },
    siteSettings: {
      brandName: brandCandidate.slice(0, 100),
      tagline: metaDescription ? metaDescription.slice(0, 220) : null,
      contactEmail: mailtoMatch,
      contactPhone: null,
      whatsappNumber: waMatch,
      address: null,
      logoPath: null,
      darkLogoPath: null,
      faviconPath: null,
      socialLinks: null,
    },
    menus: {
      header: navLinks,
      footer: navLinks.slice(0, 4),
    },
    categories:
      detectedProducts.length > 0
        ? [{ name: "Linha Principal", slug: "linha-principal", description: null, position: 0 }]
        : [],
    products: detectedProducts.map((p) => ({
      name: p.name,
      slug: p.slug,
      categorySlug: "linha-principal",
      summary: p.summary,
      descriptionHtml: `<p>${p.summary}</p>`,
      application: null,
      imagePaths: [],
      status: ContentStatus.PUBLISHED,
    })),
    pages,
    articles: [],
    projectCases: [],
    redirects: [],
  };

  const validated = sitePackageManifestSchema.safeParse(candidateManifest);
  const draftManifest = validated.success ? validated.data : candidateManifest;

  const unmappedFiles = Array.from(entries.keys()).filter(
    (k) => !/\.html?$/i.test(k) && !IMAGE_EXT_REGEX.test(k) && !/\.(css|js|json)$/i.test(k),
  );

  if (!heroImagePath) {
    warnings.push("Nenhuma imagem raster (JPG/PNG/WEBP) mapeada automaticamente para o Hero.");
  }
  if (!mailtoMatch && !waMatch) {
    warnings.push(
      "Nenhum e-mail ou WhatsApp oficial encontrado; campos definidos como null para evitar dados inventados.",
    );
  }
  warnings.push(
    "Conversão heurística concluída: revise títulos, seções e paths de imagem no JSON antes do Dry-Run.",
  );

  let score = 50;
  if (htmlEntries.length > 0) score += 15;
  if (detectedColors.length > 0) score += 10;
  if (assetFiles.length > 0) score += 10;
  if (navLinks.length >= 2) score += 5;
  if (detectedProducts.length > 0) score += 10;

  return {
    draftManifest,
    report: {
      score: Math.min(100, score),
      detectedPages: htmlEntries.map(([path]) => path),
      detectedColors,
      detectedAssets: assetFiles,
      detectedProductsCount: detectedProducts.length,
      warnings,
      unmappedFiles,
    },
    assetsFound: assetFiles,
  };
}
