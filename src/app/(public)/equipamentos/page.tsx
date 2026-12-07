import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PublicSiteShell } from "@/components/public/site-shell";
import { JsonLdScript } from "@/components/seo/json-ld-script";
import { getActiveBanners, getActivePromotions } from "@/modules/campaigns/service";
import { listCategories, getPublishedProducts } from "@/modules/products/service";
import { loadPublicSiteContext, shellPropsFromContext } from "@/modules/public/site-context";
import { buildBreadcrumbJsonLd } from "@/modules/seo/json-ld";
import { buildPageMetadata } from "@/modules/seo/metadata";
import { withBasePath } from "@/modules/tenants/reserved-slugs";

function resolveEquipmentImage(slug: string, basePath: string, mediaAssetId?: string): string {
  if (mediaAssetId) return withBasePath(basePath, `/api/media/${mediaAssetId}`);
  if (slug.includes("misturador")) return "/images/moinho/misturador-mh1000.jpg";
  if (slug.includes("silo") || slug.includes("rosca")) return "/images/moinho/silos-fabrica.jpg";
  if (slug.includes("unidade") || slug.includes("linha"))
    return "/images/moinho/linha-integrada.jpg";
  return "/images/moinho/moinho-mm500.jpg";
}

export async function generateMetadata(): Promise<Metadata> {
  const ctx = await loadPublicSiteContext();
  if (!ctx) return { title: "Equipamentos" };

  return buildPageMetadata({
    baseOrigin: ctx.baseOrigin,
    path: withBasePath(ctx.basePath, "/equipamentos"),
    title: `Catálogo de Equipamentos | ${ctx.brandName}`,
    description: `Catálogo industrial de equipamentos da ${ctx.brandName}.`,
    robotsIndex: ctx.settings.allowSearchIndexing,
    brandName: ctx.brandName,
  });
}

async function CatalogContent({ searchParams }: { searchParams: Promise<{ categoria?: string }> }) {
  const [ctx, { categoria }] = await Promise.all([loadPublicSiteContext(), searchParams]);
  if (!ctx) {
    notFound();
  }

  const [categories, products, catalogBanners, activePromotions] = await Promise.all([
    listCategories(ctx.tenant.tenantId),
    getPublishedProducts(ctx.tenant.tenantId, { categorySlug: categoria, limit: 48 }),
    getActiveBanners(ctx.tenant.tenantId, "catalog-top"),
    getActivePromotions(ctx.tenant.tenantId),
  ]);

  return (
    <PublicSiteShell {...shellPropsFromContext(ctx)}>
      {catalogBanners.length > 0 ? (
        <div className="bg-[#F58321] px-4 py-2.5 text-center text-sm font-semibold text-[#241F21]">
          {catalogBanners[0].title}
          {catalogBanners[0].ctaLabel && catalogBanners[0].ctaHref ? (
            <>
              {" · "}
              <Link
                href={withBasePath(ctx.basePath, catalogBanners[0].ctaHref)}
                className="underline"
              >
                {catalogBanners[0].ctaLabel}
              </Link>
            </>
          ) : null}
        </div>
      ) : null}
      <JsonLdScript
        data={buildBreadcrumbJsonLd([
          { name: "Início", url: `${ctx.siteUrl}/` },
          { name: "Equipamentos", url: `${ctx.siteUrl}/equipamentos` },
        ])}
      />

      <section className="border-b border-[#3E3739] bg-[#241F21] px-4 py-14 text-white lg:px-6">
        <div className="mx-auto max-w-7xl space-y-3">
          <nav aria-label="Breadcrumb" className="text-xs font-semibold text-[#B8B5B7]">
            <Link href={withBasePath(ctx.basePath, "/")} className="hover:text-white">
              Início
            </Link>{" "}
            / <span className="text-[#F58321]">Equipamentos</span>
          </nav>
          <h1 className="font-display text-4xl font-bold uppercase tracking-tight md:text-5xl">
            Catálogo de Equipamentos Industriais
          </h1>
          <p className="max-w-2xl text-base text-[#F2F3F4]">
            Consulte as linhas publicadas e solicite atendimento técnico para sua operação.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl space-y-8 px-4 py-12 lg:px-6">
        {activePromotions.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {activePromotions.map((promo) => (
              <div
                key={promo.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-[#F58321]/40 bg-[#F58321]/10 p-5"
              >
                <div className="space-y-1">
                  <span className="inline-block rounded bg-[#F58321] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#241F21]">
                    Condição Especial
                  </span>
                  <h2 className="font-display text-xl font-bold uppercase text-[#241F21]">
                    {promo.title}
                  </h2>
                  {promo.description ? (
                    <p className="text-xs leading-relaxed text-[#241F21]/85">{promo.description}</p>
                  ) : null}
                  {promo.endsAt ? (
                    <p className="text-[11px] font-semibold text-[#A34C00]">
                      Válida até {new Date(promo.endsAt).toLocaleDateString("pt-BR")}
                    </p>
                  ) : null}
                </div>
                <div>
                  <Link
                    href={withBasePath(ctx.basePath, promo.ctaHref || "/contato")}
                    className="inline-flex items-center rounded bg-[#241F21] px-3.5 py-2 text-xs font-bold uppercase text-white hover:bg-[#3E3739]"
                  >
                    {promo.ctaLabel || "Solicitar condição"} →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {categories.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            <Link
              href={withBasePath(ctx.basePath, "/equipamentos")}
              className={`rounded border px-4 py-2 text-xs font-semibold uppercase tracking-wide ${!categoria ? "border-[#F58321] bg-[#F58321] text-[#241F21]" : "border-[#D4D6D9] bg-white text-[#241F21] hover:bg-[#F2F3F4]"}`}
            >
              Todos
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={withBasePath(
                  ctx.basePath,
                  `/equipamentos?categoria=${encodeURIComponent(cat.slug)}`,
                )}
                className={`rounded border px-4 py-2 text-xs font-semibold uppercase tracking-wide ${categoria === cat.slug ? "border-[#F58321] bg-[#F58321] text-[#241F21]" : "border-[#D4D6D9] bg-white text-[#241F21] hover:bg-[#F2F3F4]"}`}
              >
                {cat.name}
              </Link>
            ))}
          </div>
        ) : null}

        {products.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#D4D6D9] p-8 text-center text-sm text-[#5C5C5C]">
            Nenhum equipamento publicado no momento. Os produtos cadastrados pelo painel aparecerão
            aqui após publicação.
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => {
              const imageUrl = resolveEquipmentImage(
                product.slug,
                ctx.basePath,
                product.images[0]?.mediaAssetId,
              );
              return (
                <article
                  key={product.id}
                  className="flex flex-col justify-between overflow-hidden rounded-lg border border-[#D4D6D9] bg-white transition-shadow hover:shadow-md"
                >
                  <div>
                    <div className="aspect-[4/3] overflow-hidden border-b border-[#D4D6D9] bg-[#F2F3F4]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imageUrl}
                        alt={product.images[0]?.mediaAsset.altText ?? product.name}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div className="p-5">
                      {product.category ? (
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#A34C00]">
                          {product.category.name}
                        </p>
                      ) : null}
                      <h2 className="mt-1 text-lg font-semibold text-[#241F21]">
                        <Link
                          href={withBasePath(ctx.basePath, `/equipamentos/${product.slug}`)}
                          className="hover:underline"
                        >
                          {product.name}
                        </Link>
                      </h2>
                      {product.summary ? (
                        <p className="mt-2 text-sm leading-relaxed text-[#5C5C5C]">
                          {product.summary}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex gap-2 px-5 pb-5">
                    <Link
                      href={withBasePath(ctx.basePath, `/equipamentos/${product.slug}`)}
                      className="flex-1 rounded border border-[#D4D6D9] bg-[#F2F3F4] px-4 py-2 text-center text-xs font-semibold uppercase tracking-wide text-[#241F21] hover:bg-[#E5E7EB]"
                    >
                      Ver Detalhes
                    </Link>
                    <Link
                      href={withBasePath(ctx.basePath, "/contato")}
                      className="rounded bg-[#F58321] px-4 py-2 text-xs font-semibold uppercase tracking-wide text-[#241F21] hover:opacity-90"
                    >
                      Orçamento
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="bg-[#241F21] px-4 py-12 text-white lg:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-3xl font-bold uppercase">
              Precisa de um equipamento sob medida?
            </h2>
            <p className="mt-1 text-sm text-[#B8B5B7]">
              Nossa equipe dimensiona potência, granulometria e integração com sua linha.
            </p>
          </div>
          <Link
            href={withBasePath(ctx.basePath, "/contato")}
            className="rounded bg-[#F58321] px-6 py-3 text-sm font-semibold text-[#241F21]"
          >
            Falar com Engenharia
          </Link>
        </div>
      </section>
    </PublicSiteShell>
  );
}

export default function EquipamentosPage({
  searchParams,
}: {
  searchParams: Promise<{ categoria?: string }>;
}) {
  return (
    <Suspense
      fallback={<div className="px-6 py-16 text-center text-sm text-[#5C5C5C]">Carregando...</div>}
    >
      <CatalogContent searchParams={searchParams} />
    </Suspense>
  );
}
