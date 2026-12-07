import type { Metadata } from "next";
import { buildPageMetadata } from "@/modules/seo/metadata";
import { buildRobotsTxt } from "@/modules/seo/robots";
import { renderSitemapXml, type SitemapEntry } from "@/modules/seo/sitemap";

export const SAAS_BRAND_NAME = "RKSpace";
export const SAAS_DEFAULT_TITLE = "RKSpace — Seu negócio. Seu espaço digital.";
export const SAAS_DEFAULT_DESCRIPTION =
  "Crie, publique e gerencie o site da sua empresa em uma plataforma completa, com editor visual, gestão de conteúdos, catálogo de produtos, SEO técnico e inteligência artificial.";

export function buildSaasRootMetadata(
  baseOrigin: string,
  overrides?: { brandName?: string; tagline?: string | null; faviconUrl?: string | null },
): Metadata {
  const brandName = overrides?.brandName?.trim() || SAAS_BRAND_NAME;
  const title =
    brandName === SAAS_BRAND_NAME
      ? SAAS_DEFAULT_TITLE
      : `${brandName} — Plataforma SaaS de Criação e Gestão de Websites`;
  const description = overrides?.tagline?.trim() || SAAS_DEFAULT_DESCRIPTION;
  return buildPageMetadata({
    baseOrigin,
    path: "/",
    title,
    description,
    faviconUrl: overrides?.faviconUrl?.trim() || "/brand/rkspace-icon.svg",
    robotsIndex: true,
    robotsFollow: true,
    brandName,
    type: "website",
  });
}

export function buildSaasRootRobotsTxt(baseOrigin: string): string {
  const base = buildRobotsTxt({
    baseOrigin,
    allowSearchIndexing: true,
    allowOaiSearchBot: true,
    allowGptBot: false,
  });

  return base.replace("Disallow: /admin", "Disallow: /admin\nDisallow: /backoffice");
}

export function buildSaasRootSitemapXml(baseOrigin: string): string {
  const normalized = baseOrigin.replace(/\/+$/, "");
  const entries: SitemapEntry[] = [
    {
      loc: `${normalized}/`,
    },
  ];
  return renderSitemapXml(entries);
}
