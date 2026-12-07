import type { Metadata } from "next";
import { buildPageMetadata } from "@/modules/seo/metadata";
import { buildRobotsTxt } from "@/modules/seo/robots";
import { renderSitemapXml, type SitemapEntry } from "@/modules/seo/sitemap";

export const SAAS_BRAND_NAME = "MoinhoCMS";
export const SAAS_DEFAULT_TITLE =
  "MoinhoCMS — Plataforma SaaS CMS Multi-Tenant para Empresas e Indústrias B2B";
export const SAAS_DEFAULT_DESCRIPTION =
  "Crie, gerencie e publique sites institucionais e catálogos técnicos B2B com Page Builder visual, Copiloto IA, SEO técnico, leads LGPD e domínio próprio com SSL automático.";

export function buildSaasRootMetadata(
  baseOrigin: string,
  overrides?: { brandName?: string; tagline?: string | null },
): Metadata {
  const brandName = overrides?.brandName?.trim() || SAAS_BRAND_NAME;
  const title =
    brandName === SAAS_BRAND_NAME
      ? SAAS_DEFAULT_TITLE
      : `${brandName} — Plataforma SaaS CMS Multi-Tenant B2B`;
  const description = overrides?.tagline?.trim() || SAAS_DEFAULT_DESCRIPTION;
  return buildPageMetadata({
    baseOrigin,
    path: "/",
    title,
    description,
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
