import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PublicSiteShell } from "@/components/public/site-shell";
import { JsonLdScript } from "@/components/seo/json-ld-script";
import { getPublishedArticles } from "@/modules/content/service";
import { loadPublicSiteContext } from "@/modules/public/site-context";
import { buildBreadcrumbJsonLd } from "@/modules/seo/json-ld";
import { buildPageMetadata } from "@/modules/seo/metadata";

function resolveArticleImage(slug: string, coverImageId: string | null): string {
  if (coverImageId) return `/api/media/${coverImageId}`;
  if (slug.includes("misturador")) return "/images/moinho/artigo-mistura.jpg";
  if (slug.includes("manutencao")) return "/images/moinho/artigo-manutencao.jpg";
  return "/images/moinho/artigo-moagem.jpg";
}

export async function generateMetadata(): Promise<Metadata> {
  const ctx = await loadPublicSiteContext();
  if (!ctx) return { title: "Conteúdos Técnicos" };

  return buildPageMetadata({
    baseOrigin: ctx.baseOrigin,
    path: "/conteudos",
    title: `Conteúdos Técnicos | ${ctx.brandName}`,
    description: `Artigos e guias técnicos publicados por ${ctx.brandName}.`,
    robotsIndex: ctx.settings.allowSearchIndexing,
    brandName: ctx.brandName,
  });
}

async function ConteudosContent() {
  const ctx = await loadPublicSiteContext();
  if (!ctx) {
    notFound();
  }

  const articles = await getPublishedArticles(ctx.tenant.tenantId, 30);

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
        ])}
      />

      <section className="border-b border-[#3E3739] bg-[#241F21] px-4 py-14 text-white lg:px-6">
        <div className="mx-auto max-w-7xl space-y-3">
          <nav aria-label="Breadcrumb" className="text-xs font-semibold text-[#B8B5B7]">
            <Link href="/" className="hover:text-white">
              Início
            </Link>{" "}
            / <span className="text-[#F58321]">Conteúdos Técnicos</span>
          </nav>
          <h1 className="font-display text-4xl font-bold uppercase tracking-tight md:text-5xl">
            Engenharia, processos e conhecimento industrial
          </h1>
          <p className="max-w-2xl text-base text-[#F2F3F4]">
            Artigos técnicos, checklists de manutenção e boas práticas operacionais.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 lg:px-6">
        {articles.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#D4D6D9] p-8 text-center text-sm text-[#5C5C5C]">
            Nenhum artigo publicado até o momento.
          </p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => (
              <article
                key={article.id}
                className="overflow-hidden rounded-lg border border-[#D4D6D9] bg-white transition-shadow hover:shadow-md"
              >
                <div className="aspect-[16/10] overflow-hidden border-b border-[#D4D6D9] bg-[#F2F3F4]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolveArticleImage(article.slug, article.coverImageId)}
                    alt={article.title}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="space-y-2 p-5">
                  <h2 className="text-lg font-semibold text-[#241F21]">
                    <Link href={`/conteudos/${article.slug}`} className="hover:underline">
                      {article.title}
                    </Link>
                  </h2>
                  {article.excerpt ? (
                    <p className="text-sm leading-relaxed text-[#5C5C5C]">{article.excerpt}</p>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </PublicSiteShell>
  );
}

export default function ConteudosPage() {
  return (
    <Suspense
      fallback={<div className="px-6 py-16 text-center text-sm text-[#5C5C5C]">Carregando...</div>}
    >
      <ConteudosContent />
    </Suspense>
  );
}
