import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { PageSectionsRenderer } from "@/components/page-builder/section-renderer";
import { PublicSiteShell } from "@/components/public/site-shell";
import { JsonLdScript } from "@/components/seo/json-ld-script";
import { getPublishedProjectCases } from "@/modules/campaigns/service";
import { getPublishedArticles } from "@/modules/content/service";
import { listPageSections } from "@/modules/page-builder/service";
import {
  extractPublishedSectionsFromRevision,
  getPublishedPageBySlug,
} from "@/modules/pages/service";
import { getPublishedProducts, listCategories } from "@/modules/products/service";
import { loadPublicSiteContext, shellPropsFromContext } from "@/modules/public/site-context";
import { buildBreadcrumbJsonLd, buildWebPageJsonLd } from "@/modules/seo/json-ld";
import { buildPageMetadata } from "@/modules/seo/metadata";
import { resolveActiveRedirect } from "@/modules/seo/service";
import { withBasePath } from "@/modules/tenants/reserved-slugs";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const [ctx, { slug }] = await Promise.all([loadPublicSiteContext(), params]);
  if (!ctx) return { title: "Página" };

  const page = await getPublishedPageBySlug(ctx.tenant.tenantId, slug);
  if (!page) {
    return { title: "Página não encontrada" };
  }

  return buildPageMetadata({
    baseOrigin: ctx.baseOrigin,
    path: withBasePath(ctx.basePath, `/${page.slug}`),
    title: page.seoTitle || `${page.title} | ${ctx.brandName}`,
    description: page.seoDescription || page.summary,
    canonicalUrl: page.canonicalUrl,
    ogImageUrl: page.ogImageUrl,
    robotsIndex: ctx.settings.allowSearchIndexing && page.robotsIndex,
    robotsFollow: page.robotsFollow,
    brandName: ctx.brandName,
  });
}

async function CmsPageContent({ params }: { params: Promise<{ slug: string }> }) {
  const [ctx, { slug }] = await Promise.all([loadPublicSiteContext(), params]);
  if (!ctx) {
    notFound();
  }

  const redirectRule = await resolveActiveRedirect(ctx.tenant.tenantId, `/${slug}`);
  if (redirectRule) {
    permanentRedirect(withBasePath(ctx.basePath, redirectRule.toPath));
  }

  const page = await getPublishedPageBySlug(ctx.tenant.tenantId, slug);
  if (!page) {
    notFound();
  }

  const publishedSections = extractPublishedSectionsFromRevision(page.publishedRevision?.snapshot);

  const [fallbackSections, products, categories, projects, articles] = await Promise.all([
    publishedSections
      ? Promise.resolve(publishedSections)
      : listPageSections(ctx.tenant.tenantId, page.id, { onlyVisible: true }),
    getPublishedProducts(ctx.tenant.tenantId, { limit: 12 }),
    listCategories(ctx.tenant.tenantId),
    getPublishedProjectCases(ctx.tenant.tenantId, 6),
    getPublishedArticles(ctx.tenant.tenantId, 6),
  ]);
  const sections = fallbackSections;

  return (
    <PublicSiteShell {...shellPropsFromContext(ctx)}>
      <JsonLdScript
        data={buildWebPageJsonLd({
          name: page.title,
          url: `${ctx.siteUrl}/${page.slug}`,
          description: page.summary,
        })}
      />
      <JsonLdScript
        data={buildBreadcrumbJsonLd([
          { name: "Início", url: `${ctx.siteUrl}/` },
          { name: page.title, url: `${ctx.siteUrl}/${page.slug}` },
        ])}
      />

      {sections.length > 0 ? (
        <PageSectionsRenderer
          sections={sections}
          basePath={ctx.basePath}
          dynamicData={{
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
          }}
        />
      ) : (
        <section className="mx-auto max-w-4xl space-y-4 px-6 py-14">
          <h1 className="text-3xl font-bold tracking-tight">{page.title}</h1>
          {page.summary ? <p className="text-base text-zinc-600">{page.summary}</p> : null}
        </section>
      )}
    </PublicSiteShell>
  );
}

export default function DynamicCmsPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense
      fallback={<div className="px-6 py-16 text-center text-sm text-zinc-500">Carregando...</div>}
    >
      <CmsPageContent params={params} />
    </Suspense>
  );
}
