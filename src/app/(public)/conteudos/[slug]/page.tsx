import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { PublicSiteShell } from "@/components/public/site-shell";
import { JsonLdScript } from "@/components/seo/json-ld-script";
import { getPublishedArticleBySlug } from "@/modules/content/service";
import { loadPublicSiteContext } from "@/modules/public/site-context";
import { buildArticleJsonLd, buildBreadcrumbJsonLd } from "@/modules/seo/json-ld";
import { buildPageMetadata } from "@/modules/seo/metadata";
import { resolveActiveRedirect } from "@/modules/seo/service";

function resolveArticleImage(slug: string, coverImageId: string | null): string {
  if (coverImageId) return `/api/media/${coverImageId}`;
  if (slug.includes("misturador")) return "/images/moinho/artigo-mistura.jpg";
  if (slug.includes("manutencao")) return "/images/moinho/artigo-manutencao.jpg";
  return "/images/moinho/artigo-moagem.jpg";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const [ctx, { slug }] = await Promise.all([loadPublicSiteContext(), params]);
  if (!ctx) return { title: "Artigo" };

  const article = await getPublishedArticleBySlug(ctx.tenant.tenantId, slug);
  if (!article) {
    return { title: "Artigo não encontrado" };
  }

  return buildPageMetadata({
    baseOrigin: ctx.baseOrigin,
    path: `/conteudos/${article.slug}`,
    title: article.seoTitle || `${article.title} | ${ctx.brandName}`,
    description: article.seoDescription || article.excerpt,
    robotsIndex: ctx.settings.allowSearchIndexing && article.robotsIndex,
    robotsFollow: article.robotsFollow,
    brandName: ctx.brandName,
    type: "article",
  });
}

async function ArticleDetailContent({ params }: { params: Promise<{ slug: string }> }) {
  const [ctx, { slug }] = await Promise.all([loadPublicSiteContext(), params]);
  if (!ctx) {
    notFound();
  }

  const article = await getPublishedArticleBySlug(ctx.tenant.tenantId, slug);
  if (!article) {
    const redirectRule = await resolveActiveRedirect(ctx.tenant.tenantId, `/conteudos/${slug}`);
    if (redirectRule) {
      permanentRedirect(redirectRule.toPath);
    }
    notFound();
  }

  return (
    <PublicSiteShell
      brandName={ctx.brandName}
      baseOrigin={ctx.baseOrigin}
      contactEmail={ctx.settings.contactEmail}
      contactPhone={ctx.settings.contactPhone}
      whatsappHref={ctx.whatsappHref}
      logoUrl={ctx.logoUrl}
      address={ctx.settings.address}
      tagline={ctx.settings.tagline}
      socialLinks={ctx.socialLinks}
      menuItems={ctx.menuItems}
      footerMenuItems={ctx.footerMenuItems}
    >
      <JsonLdScript
        data={buildBreadcrumbJsonLd([
          { name: "Início", url: `${ctx.baseOrigin}/` },
          { name: "Conteúdos", url: `${ctx.baseOrigin}/conteudos` },
          { name: article.title, url: `${ctx.baseOrigin}/conteudos/${article.slug}` },
        ])}
      />
      <JsonLdScript
        data={buildArticleJsonLd({
          headline: article.title,
          url: `${ctx.baseOrigin}/conteudos/${article.slug}`,
          description: article.excerpt,
          publishedAt: article.publishedAt,
          updatedAt: article.updatedAt,
          publisherName: ctx.brandName,
        })}
      />

      <section className="border-b border-[#3E3739] bg-[#241F21] px-4 py-12 text-white lg:px-6">
        <div className="mx-auto max-w-4xl space-y-3">
          <nav aria-label="Breadcrumb" className="text-xs font-semibold text-[#B8B5B7]">
            <Link href="/" className="hover:text-white">
              Início
            </Link>{" "}
            /{" "}
            <Link href="/conteudos" className="hover:text-white">
              Conteúdos
            </Link>{" "}
            / <span className="text-[#F58321]">{article.title}</span>
          </nav>
          <h1 className="font-display text-3xl font-bold uppercase tracking-tight md:text-5xl">
            {article.title}
          </h1>
          {article.excerpt ? <p className="text-base text-[#F2F3F4]">{article.excerpt}</p> : null}
        </div>
      </section>

      <article className="mx-auto max-w-4xl space-y-8 px-4 py-12 lg:px-6">
        <div className="overflow-hidden rounded-lg border border-[#D4D6D9]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolveArticleImage(article.slug, article.coverImageId)}
            alt={article.title}
            className="aspect-[16/9] w-full object-cover"
          />
        </div>

        <div
          className="space-y-4 text-base leading-relaxed text-[#241F21]"
          dangerouslySetInnerHTML={{ __html: article.bodySanitized }}
        />

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#D4D6D9] bg-[#F2F3F4] p-6">
          <p className="text-sm font-semibold text-[#241F21]">
            Quer avaliar qual equipamento se adapta melhor ao seu processo?
          </p>
          <Link
            href="/contato"
            className="rounded bg-[#F58321] px-5 py-2.5 text-sm font-semibold text-[#241F21]"
          >
            Falar com a engenharia
          </Link>
        </div>
      </article>
    </PublicSiteShell>
  );
}

export default function ArticleDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense
      fallback={<div className="px-6 py-16 text-center text-sm text-[#5C5C5C]">Carregando...</div>}
    >
      <ArticleDetailContent params={params} />
    </Suspense>
  );
}
