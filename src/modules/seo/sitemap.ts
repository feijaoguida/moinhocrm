import { ContentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface SitemapEntry {
  loc: string;
  lastmod?: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Collects published, indexable, canonical URLs strictly for the given tenantId.
 */
export async function buildTenantSitemapEntries(
  tenantId: string,
  baseOrigin: string,
): Promise<SitemapEntry[]> {
  const now = new Date();
  const [pages, products, articles, projects] = await Promise.all([
    prisma.page.findMany({
      where: {
        tenantId,
        status: ContentStatus.PUBLISHED,
        publishedAt: { lte: now },
        robotsIndex: true,
      },
      orderBy: { updatedAt: "desc" },
      take: 1000,
      select: { slug: true, updatedAt: true },
    }),
    prisma.product.findMany({
      where: {
        tenantId,
        status: ContentStatus.PUBLISHED,
        publishedAt: { lte: now },
        robotsIndex: true,
      },
      orderBy: { updatedAt: "desc" },
      take: 1000,
      select: { slug: true, updatedAt: true },
    }),
    prisma.article.findMany({
      where: {
        tenantId,
        status: ContentStatus.PUBLISHED,
        publishedAt: { lte: now },
        robotsIndex: true,
      },
      orderBy: { updatedAt: "desc" },
      take: 1000,
      select: { slug: true, updatedAt: true },
    }),
    prisma.projectCase.findMany({
      where: {
        tenantId,
        status: ContentStatus.PUBLISHED,
        publishedAt: { lte: now },
      },
      orderBy: { updatedAt: "desc" },
      take: 500,
      select: { slug: true, updatedAt: true },
    }),
  ]);

  const entries: SitemapEntry[] = [
    { loc: `${baseOrigin}/` },
    { loc: `${baseOrigin}/equipamentos` },
    { loc: `${baseOrigin}/projetos` },
    { loc: `${baseOrigin}/conteudos` },
    { loc: `${baseOrigin}/contato` },
  ];
  const seen = new Set<string>(entries.map((e) => e.loc));

  for (const page of pages) {
    const path = page.slug === "home" || page.slug === "inicio" ? "/" : `/${page.slug}`;
    const loc = `${baseOrigin}${path}`;
    if (!seen.has(loc)) {
      seen.add(loc);
      entries.push({ loc, lastmod: page.updatedAt.toISOString() });
    }
  }

  for (const product of products) {
    const loc = `${baseOrigin}/equipamentos/${product.slug}`;
    if (!seen.has(loc)) {
      seen.add(loc);
      entries.push({ loc, lastmod: product.updatedAt.toISOString() });
    }
  }

  for (const article of articles) {
    const loc = `${baseOrigin}/conteudos/${article.slug}`;
    if (!seen.has(loc)) {
      seen.add(loc);
      entries.push({ loc, lastmod: article.updatedAt.toISOString() });
    }
  }

  for (const project of projects) {
    const loc = `${baseOrigin}/projetos/${project.slug}`;
    if (!seen.has(loc)) {
      seen.add(loc);
      entries.push({ loc, lastmod: project.updatedAt.toISOString() });
    }
  }

  return entries;
}

/**
 * Renders valid XML sitemap markup from pre-filtered canonical entries.
 */
export function renderSitemapXml(entries: readonly SitemapEntry[]): string {
  const urls = entries
    .map((entry) => {
      const lastmodTag = entry.lastmod ? `<lastmod>${escapeXml(entry.lastmod)}</lastmod>` : "";
      return `  <url><loc>${escapeXml(entry.loc)}</loc>${lastmodTag}</url>`;
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urls,
    "</urlset>",
    "",
  ].join("\n");
}
