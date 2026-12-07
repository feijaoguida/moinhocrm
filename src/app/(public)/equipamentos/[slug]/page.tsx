import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { ProductGallery, type ProductGalleryImage } from "@/components/public/product-gallery";
import { QuoteRequestForm } from "@/components/public/quote-request-form";
import { PublicSiteShell } from "@/components/public/site-shell";
import { JsonLdScript } from "@/components/seo/json-ld-script";
import {
  getPublishedProductBySlug,
  getPublishedProducts,
  type SpecificationItem,
} from "@/modules/products/service";
import { loadPublicSiteContext, shellPropsFromContext } from "@/modules/public/site-context";
import { buildBreadcrumbJsonLd, buildProductJsonLd } from "@/modules/seo/json-ld";
import { buildPageMetadata } from "@/modules/seo/metadata";
import { resolveActiveRedirect } from "@/modules/seo/service";
import { withBasePath } from "@/modules/tenants/reserved-slugs";
import { resolveProductFallbackImageUrl, type ThemeKey } from "@/modules/themes/registry";

function buildFallbackGallery(
  productName: string,
  slug: string,
  themeKey: ThemeKey,
  tenantSlug: string,
): ProductGalleryImage[] {
  const primary = resolveProductFallbackImageUrl(slug, themeKey, tenantSlug);
  if (themeKey === "aqua-clean") {
    const candidates: ProductGalleryImage[] = [
      { src: primary, alt: `${productName} — vista principal` },
      {
        src: "/images/jcbebedouros/bebedouro-inox-hero.jpg",
        alt: `${productName} — bebedouro em aço inox`,
      },
      {
        src: "/images/jcbebedouros/institucional-despacho-nacional.jpg",
        alt: `${productName} — despacho nacional`,
      },
    ];
    const seen = new Set<string>();
    return candidates.filter((item) => {
      if (seen.has(item.src)) return false;
      seen.add(item.src);
      return true;
    });
  }

  const complementary =
    primary === "/images/moinho/misturador-mh1000.jpg"
      ? "/images/moinho/moinho-mm500.jpg"
      : "/images/moinho/misturador-mh1000.jpg";

  const candidates: ProductGalleryImage[] = [
    { src: primary, alt: `${productName} — vista principal` },
    {
      src: "/images/moinho/linha-integrada.jpg",
      alt: `${productName} integrado em linha produtiva`,
    },
    { src: complementary, alt: `${productName} — detalhes construtivos em aço inox` },
  ];

  const seen = new Set<string>();
  return candidates.filter((item) => {
    if (seen.has(item.src)) return false;
    seen.add(item.src);
    return true;
  });
}

function parseApplicationItems(application: string | null): string[] {
  if (!application) return [];
  const raw = application
    .split(/\n|;/)
    .map((item) => item.trim())
    .filter(Boolean);
  return raw;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const [ctx, { slug }] = await Promise.all([loadPublicSiteContext(), params]);
  if (!ctx) return { title: "Equipamento" };

  const product = await getPublishedProductBySlug(ctx.tenant.tenantId, slug);
  if (!product) {
    return { title: "Equipamento não encontrado" };
  }

  return buildPageMetadata({
    baseOrigin: ctx.baseOrigin,
    path: withBasePath(ctx.basePath, `/equipamentos/${product.slug}`),
    title: product.seoTitle || `${product.name} | ${ctx.brandName}`,
    description: product.seoDescription || product.summary,
    robotsIndex: ctx.settings.allowSearchIndexing && product.robotsIndex,
    robotsFollow: product.robotsFollow,
    brandName: ctx.brandName,
  });
}

async function ProductDetailContent({ params }: { params: Promise<{ slug: string }> }) {
  const [ctx, { slug }] = await Promise.all([loadPublicSiteContext(), params]);
  if (!ctx) {
    notFound();
  }

  const product = await getPublishedProductBySlug(ctx.tenant.tenantId, slug);
  if (!product) {
    const redirectRule = await resolveActiveRedirect(ctx.tenant.tenantId, `/equipamentos/${slug}`);
    if (redirectRule) {
      permanentRedirect(withBasePath(ctx.basePath, redirectRule.toPath));
    }
    notFound();
  }

  const relatedCandidates = await getPublishedProducts(ctx.tenant.tenantId, { limit: 4 });
  const relatedProducts = relatedCandidates.filter((item) => item.id !== product.id).slice(0, 3);

  const specs = Array.isArray(product.specifications)
    ? (product.specifications as SpecificationItem[])
    : [];
  const highlights = Array.isArray(product.highlights) ? (product.highlights as string[]) : [];
  const applicationItems = parseApplicationItems(product.application);

  const isAqua = ctx.themeKey === "aqua-clean";
  const galleryImages: ProductGalleryImage[] =
    product.images.length > 0
      ? product.images.map((img) => ({
          src: withBasePath(ctx.basePath, `/api/media/${img.mediaAssetId}`),
          alt: img.mediaAsset.altText ?? product.name,
        }))
      : buildFallbackGallery(product.name, product.slug, ctx.themeKey, ctx.tenant.slug);

  const jsonLdImages = galleryImages.map((img) =>
    img.src.startsWith("http") ? img.src : `${ctx.baseOrigin}${img.src}`,
  );

  return (
    <PublicSiteShell {...shellPropsFromContext(ctx)}>
      <JsonLdScript
        data={buildBreadcrumbJsonLd([
          { name: "Início", url: `${ctx.siteUrl}/` },
          { name: "Equipamentos", url: `${ctx.siteUrl}/equipamentos` },
          { name: product.name, url: `${ctx.siteUrl}/equipamentos/${product.slug}` },
        ])}
      />
      <JsonLdScript
        data={buildProductJsonLd({
          name: product.name,
          url: `${ctx.siteUrl}/equipamentos/${product.slug}`,
          description: product.summary,
          brandName: ctx.brandName,
          categoryName: product.category?.name ?? null,
          imageUrls: jsonLdImages,
        })}
      />

      <div
        className={`border-b ${isAqua ? "border-[#DCE2F3] bg-[#F8FAFC]" : "border-[#D4D6D9] bg-[#F2F3F4]"}`}
      >
        <div className="mx-auto max-w-7xl px-4 py-3 lg:px-6">
          <nav
            aria-label="Breadcrumb"
            className={`flex flex-wrap items-center gap-2 text-xs font-semibold ${
              isAqua ? "text-[#585F6C]" : "text-[#5C5C5C]"
            }`}
          >
            <Link
              href={withBasePath(ctx.basePath, "/")}
              className={isAqua ? "hover:text-[#005BC0]" : "hover:text-[#241F21]"}
            >
              Início
            </Link>
            <span aria-hidden="true">›</span>
            <Link
              href={withBasePath(ctx.basePath, isAqua ? "/produtos" : "/equipamentos")}
              className={isAqua ? "hover:text-[#005BC0]" : "hover:text-[#241F21]"}
            >
              {isAqua ? "Produtos" : "Equipamentos"}
            </Link>
            <span aria-hidden="true">›</span>
            <span className={isAqua ? "text-[#0B2D6B]" : "text-[#A34C00]"}>{product.name}</span>
          </nav>
        </div>
      </div>

      <section className="bg-white py-10 lg:py-12">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-10 px-4 lg:grid-cols-12 lg:px-6">
          <div className="space-y-10 lg:col-span-8">
            <header className="space-y-3">
              {product.category ? (
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#A34C00]">
                  Categoria: {product.category.name}
                </span>
              ) : null}
              <h1 className="font-display text-4xl font-bold uppercase tracking-tight text-[#241F21] md:text-5xl">
                {product.name}
              </h1>
              {product.summary ? (
                <p className="text-base leading-relaxed text-[#5C5C5C] md:text-lg">
                  {product.summary}
                </p>
              ) : null}
            </header>

            <ProductGallery images={galleryImages} />

            {product.descriptionSanitized ? (
              <section className="space-y-3 border-t border-[#D4D6D9] pt-8">
                <h2 className="font-display text-2xl font-bold uppercase text-[#241F21] md:text-3xl">
                  Descrição Técnica
                </h2>
                <div
                  className="space-y-3 text-base leading-relaxed text-[#5C5C5C]"
                  dangerouslySetInnerHTML={{ __html: product.descriptionSanitized }}
                />
              </section>
            ) : null}

            {applicationItems.length > 0 || highlights.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {applicationItems.length > 0 ? (
                  <section className="space-y-3 rounded-md border border-[#D4D6D9] bg-[#F2F3F4] p-6">
                    <h2 className="font-display text-xl font-bold uppercase text-[#241F21]">
                      Principais Aplicações
                    </h2>
                    {applicationItems.length > 1 ? (
                      <ul className="space-y-2 text-sm text-[#5C5C5C]">
                        {applicationItems.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span
                              className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#F58321]"
                              aria-hidden="true"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm leading-relaxed text-[#5C5C5C]">
                        {applicationItems[0]}
                      </p>
                    )}
                  </section>
                ) : null}

                {highlights.length > 0 ? (
                  <section className="space-y-3 rounded-md border border-[#D4D6D9] bg-[#F2F3F4] p-6">
                    <h2 className="font-display text-xl font-bold uppercase text-[#241F21]">
                      Diferenciais Construtivos
                    </h2>
                    <ul className="space-y-2 text-sm text-[#5C5C5C]">
                      {highlights.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span
                            className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#F58321]"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}
              </div>
            ) : null}

            {specs.length > 0 ? (
              <section className="space-y-4">
                <h2 className="font-display text-2xl font-bold uppercase text-[#241F21] md:text-3xl">
                  Especificações Técnicas
                </h2>
                <div className="w-full overflow-x-auto rounded-md border border-[#D4D6D9] bg-white">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead className="border-b border-[#D4D6D9] bg-[#F2F3F4]">
                      <tr>
                        <th
                          scope="col"
                          className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#241F21]"
                        >
                          Parâmetro
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#241F21]"
                        >
                          Especificação {product.name}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D4D6D9]">
                      {specs.map((spec, idx) => (
                        <tr key={`${spec.label}-${idx}`}>
                          <td className="px-4 py-3 font-medium text-[#5C5C5C]">{spec.label}</td>
                          <td className="px-4 py-3 font-semibold text-[#241F21] tabular-nums">
                            {spec.value}
                            {spec.unit ? ` ${spec.unit}` : ""}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ) : null}

            {product.documents.length > 0 ? (
              <section className="space-y-3">
                <h2 className="font-display text-2xl font-bold uppercase text-[#241F21]">
                  Documentação técnica
                </h2>
                <ul className="space-y-1.5 text-sm">
                  {product.documents.map((doc) => (
                    <li key={doc.id}>
                      <a
                        href={withBasePath(ctx.basePath, `/api/media/${doc.mediaAssetId}`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-[#A34C00] underline hover:text-[#241F21]"
                      >
                        {doc.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          <aside id="orcamento-produto" className="lg:sticky lg:top-24 lg:col-span-4">
            <QuoteRequestForm
              productId={product.id}
              productName={product.name}
              source="product-page"
              variant="sidebar"
              themeKey={ctx.themeKey}
              whatsappHref={ctx.whatsappHref ?? undefined}
              basePath={ctx.basePath}
            />
          </aside>
        </div>
      </section>

      {relatedProducts.length > 0 ? (
        <section className="border-t border-[#D4D6D9] bg-[#F2F3F4] py-12">
          <div className="mx-auto max-w-7xl space-y-6 px-4 lg:px-6">
            <h2 className="font-display text-2xl font-bold uppercase text-[#241F21] md:text-3xl">
              Equipamentos que integram com {product.name}
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {relatedProducts.map((rel) => (
                <Link
                  key={rel.id}
                  href={withBasePath(ctx.basePath, `/equipamentos/${rel.slug}`)}
                  className="flex flex-col gap-1.5 rounded-md border border-[#D4D6D9] bg-white p-6 transition-colors hover:border-[#F58321]"
                >
                  {rel.category ? (
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#A34C00]">
                      {rel.category.name}
                    </span>
                  ) : null}
                  <h3 className="text-lg font-semibold text-[#241F21]">{rel.name}</h3>
                  {rel.summary ? (
                    <p className="text-sm leading-relaxed text-[#5C5C5C]">{rel.summary}</p>
                  ) : null}
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </PublicSiteShell>
  );
}

export default function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense
      fallback={<div className="px-6 py-16 text-center text-sm text-[#5C5C5C]">Carregando...</div>}
    >
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
