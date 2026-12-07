import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSectionsRenderer } from "@/components/page-builder/section-renderer";
import { PublicSiteShell } from "@/components/public/site-shell";
import { SaasLandingPage } from "@/components/saas/saas-landing-page";
import { getActiveBanners, getPublishedProjectCases } from "@/modules/campaigns/service";
import { getPublishedArticles } from "@/modules/content/service";
import { listPageSections } from "@/modules/page-builder/service";
import {
  extractPublishedSectionsFromRevision,
  getPublishedPageBySlug,
} from "@/modules/pages/service";
import { getPlatformSettings } from "@/modules/platform/service";
import { getPublishedProducts, listCategories } from "@/modules/products/service";
import { loadPublicSiteContext, shellPropsFromContext } from "@/modules/public/site-context";
import { getPublicSaasLandingData } from "@/modules/saas/landing-service";
import { buildSaasRootMetadata } from "@/modules/saas/seo";
import { buildBaseOrigin, buildPageMetadata } from "@/modules/seo/metadata";
import { withBasePath } from "@/modules/tenants/reserved-slugs";
import { getPlatformRootContext } from "@/modules/tenants/resolve-tenant";

export async function generateMetadata(): Promise<Metadata> {
  const ctx = await loadPublicSiteContext();
  if (!ctx) {
    const platformRoot = await getPlatformRootContext();
    if (platformRoot.isRoot) {
      const [baseOrigin, platform] = await Promise.all([
        Promise.resolve(buildBaseOrigin(platformRoot.rawHost || "localhost:3000")),
        getPlatformSettings(),
      ]);
      return buildSaasRootMetadata(baseOrigin, {
        brandName: platform.brandName,
        tagline: platform.tagline,
        faviconUrl: platform.faviconUrl,
      });
    }
    return { title: "Domínio não configurado" };
  }

  const homePage = await getPublishedPageBySlug(ctx.tenant.tenantId, "home");

  return buildPageMetadata({
    baseOrigin: ctx.baseOrigin,
    path: withBasePath(ctx.basePath, "/"),
    title: homePage?.seoTitle || homePage?.title || ctx.brandName,
    description: homePage?.seoDescription || homePage?.summary || ctx.settings.tagline,
    canonicalUrl: homePage?.canonicalUrl,
    ogImageUrl: homePage?.ogImageUrl,
    faviconUrl: ctx.faviconUrl,
    robotsIndex: ctx.settings.allowSearchIndexing && (homePage?.robotsIndex ?? true),
    robotsFollow: homePage?.robotsFollow ?? true,
    brandName: ctx.brandName,
    googleSiteVerification: ctx.settings.googleSiteVerification,
  });
}

async function PublicHomeContent({ searchParams }: { searchParams: Promise<{ plano?: string }> }) {
  const ctx = await loadPublicSiteContext();
  if (!ctx) {
    const [platformRoot, params] = await Promise.all([getPlatformRootContext(), searchParams]);
    if (platformRoot.isRoot) {
      const baseOrigin = buildBaseOrigin(platformRoot.rawHost || "localhost:3000");
      const landingData = await getPublicSaasLandingData();
      return (
        <SaasLandingPage
          baseOrigin={baseOrigin}
          initialPlan={params.plano}
          landingData={landingData}
        />
      );
    }

    return (
      <main className="mx-auto max-w-3xl px-6 py-20 text-center">
        <h1 className="text-2xl font-semibold">Site não configurado para este domínio</h1>
        <p className="mt-2 text-sm text-[#5C5C5C]">
          Verifique o domínio cadastrado e ativo no painel administrativo.
        </p>
      </main>
    );
  }

  const [homePage, topBanners, midBanners, products, categories, projects, articles] =
    await Promise.all([
      getPublishedPageBySlug(ctx.tenant.tenantId, "home"),
      getActiveBanners(ctx.tenant.tenantId, "home-top"),
      getActiveBanners(ctx.tenant.tenantId, "home-mid"),
      getPublishedProducts(ctx.tenant.tenantId, { limit: 12 }),
      listCategories(ctx.tenant.tenantId),
      getPublishedProjectCases(ctx.tenant.tenantId, 6),
      getPublishedArticles(ctx.tenant.tenantId, 6),
    ]);

  const publishedSections = homePage
    ? extractPublishedSectionsFromRevision(homePage.publishedRevision?.snapshot)
    : null;

  const sections = homePage
    ? (publishedSections ??
      (await listPageSections(ctx.tenant.tenantId, homePage.id, { onlyVisible: true })))
    : [];

  const dynamicData = {
    themeKey: ctx.themeKey,
    tenantSlug: ctx.tenant.slug,
    siteSettings: {
      brandName: ctx.brandName,
      contactEmail: ctx.settings.contactEmail,
      contactPhone: ctx.settings.contactPhone,
      address: ctx.settings.address,
    },
    products,
    categories,
    projects,
    articles,
    whatsappHref: ctx.whatsappHref,
  };

  const midIndex = Math.max(1, Math.floor(sections.length / 2));
  const firstHalf = sections.slice(0, midIndex);
  const secondHalf = sections.slice(midIndex);

  return (
    <PublicSiteShell {...shellPropsFromContext(ctx)}>
      {topBanners.length > 0 ? (
        <div className="bg-[var(--theme-action,#F58321)] px-4 py-2.5 text-center text-sm font-semibold text-[var(--theme-on-action,#241F21)]">
          {topBanners[0].title}
          {topBanners[0].ctaLabel && topBanners[0].ctaHref ? (
            <>
              {" · "}
              <Link href={withBasePath(ctx.basePath, topBanners[0].ctaHref)} className="underline">
                {topBanners[0].ctaLabel}
              </Link>
            </>
          ) : null}
        </div>
      ) : null}

      {sections.length > 0 ? (
        <>
          <PageSectionsRenderer
            sections={firstHalf}
            dynamicData={dynamicData}
            basePath={ctx.basePath}
          />
          {midBanners.length > 0 ? (
            <section className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-primary,#241F21)] px-4 py-8 text-[var(--theme-on-primary,#FFFFFF)] lg:px-6">
              <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 md:flex-row">
                <div className="flex items-center gap-4">
                  {midBanners[0].desktopImageId || midBanners[0].mobileImageId ? (
                    <picture>
                      {midBanners[0].mobileImageId ? (
                        <source
                          media="(max-width: 767px)"
                          srcSet={withBasePath(
                            ctx.basePath,
                            `/api/media/${midBanners[0].mobileImageId}`,
                          )}
                        />
                      ) : null}
                      <img
                        src={withBasePath(
                          ctx.basePath,
                          `/api/media/${midBanners[0].desktopImageId ?? midBanners[0].mobileImageId}`,
                        )}
                        alt={midBanners[0].title}
                        className="h-16 w-28 rounded object-cover"
                      />
                    </picture>
                  ) : null}
                  <p className="font-display text-2xl font-bold uppercase">{midBanners[0].title}</p>
                </div>
                {midBanners[0].ctaLabel && midBanners[0].ctaHref ? (
                  <Link
                    href={withBasePath(ctx.basePath, midBanners[0].ctaHref)}
                    className="rounded bg-[var(--theme-action,#F58321)] px-5 py-2.5 text-sm font-semibold text-[var(--theme-on-action,#241F21)] hover:opacity-90"
                  >
                    {midBanners[0].ctaLabel}
                  </Link>
                ) : null}
              </div>
            </section>
          ) : null}
          <PageSectionsRenderer
            sections={secondHalf}
            dynamicData={dynamicData}
            basePath={ctx.basePath}
          />
        </>
      ) : (
        <section className="mx-auto max-w-4xl space-y-4 px-6 py-20 text-center">
          <h1 className="font-display text-4xl font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
            {ctx.brandName}
          </h1>
          <p className="text-base text-[var(--theme-text-secondary,#5C5C5C)]">
            Configure os blocos da página inicial no Page Builder em /admin/pages.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href={withBasePath(ctx.basePath, "/equipamentos")}
              className="rounded bg-[var(--theme-action,#F58321)] px-5 py-2.5 text-sm font-semibold text-[var(--theme-on-action,#241F21)]"
            >
              Ver Equipamentos
            </Link>
            <Link
              href={withBasePath(ctx.basePath, "/contato")}
              className="rounded border border-[var(--theme-primary,#241F21)] px-5 py-2.5 text-sm font-semibold text-[var(--theme-on-surface,#241F21)]"
            >
              Solicitar Orçamento
            </Link>
          </div>
        </section>
      )}
    </PublicSiteShell>
  );
}

export default function HomePage({ searchParams }: { searchParams: Promise<{ plano?: string }> }) {
  return (
    <Suspense
      fallback={<div className="px-6 py-16 text-center text-sm text-[#5C5C5C]">Carregando...</div>}
    >
      <PublicHomeContent searchParams={searchParams} />
    </Suspense>
  );
}
