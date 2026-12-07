import Link from "next/link";
import { sanitizeRichHtml } from "@/lib/security/sanitize";
import { withBasePath } from "@/modules/tenants/reserved-slugs";
import {
  articlesGridDataSchema,
  categoriesGridDataSchema,
  clientLogosDataSchema,
  ctaDataSchema,
  faqDataSchema,
  featuresGridDataSchema,
  galleryDataSchema,
  heroDataSchema,
  imageTextDataSchema,
  isRegisteredSectionType,
  metricsDataSchema,
  processStepsDataSchema,
  productsGridDataSchema,
  projectCasesDataSchema,
  richTextDataSchema,
  SECTION_CATALOG,
  videoDataSchema,
} from "@/modules/page-builder/catalog";

export interface DynamicSectionsData {
  products?: Array<{
    id: string;
    name: string;
    slug: string;
    summary: string | null;
    category: { name: string; slug: string } | null;
    images?: Array<{ mediaAssetId: string; mediaAsset?: { altText: string | null } }>;
  }>;
  categories?: Array<{
    id: string;
    name: string;
    slug: string;
    description?: string | null;
    _count?: { products: number };
  }>;
  projects?: Array<{
    id: string;
    title: string;
    slug: string;
    clientSector: string | null;
    summary: string | null;
    coverImageId: string | null;
  }>;
  articles?: Array<{
    id: string;
    title: string;
    slug: string;
    excerpt: string | null;
    coverImageId: string | null;
  }>;
  whatsappHref?: string | null;
}

function resolveProductCardImage(slug: string, basePath: string, mediaAssetId?: string): string {
  if (mediaAssetId) return withBasePath(basePath, `/api/media/${mediaAssetId}`);
  if (slug.includes("misturador")) return "/images/moinho/misturador-mh1000.jpg";
  if (slug.includes("rosca")) return "/images/moinho/linha-integrada.jpg";
  if (slug.includes("silo")) return "/images/moinho/silos-fabrica.jpg";
  return "/images/moinho/moinho-mm500.jpg";
}

function resolveArticleCardImage(
  slug: string,
  basePath: string,
  coverImageId: string | null,
): string {
  if (coverImageId) return withBasePath(basePath, `/api/media/${coverImageId}`);
  if (slug.includes("misturador")) return "/images/moinho/artigo-mistura.jpg";
  if (slug.includes("manutencao")) return "/images/moinho/artigo-manutencao.jpg";
  return "/images/moinho/artigo-moagem.jpg";
}

const PROJECT_FALLBACKS = [
  "/images/moinho/silos-fabrica.jpg",
  "/images/moinho/artigo-mistura.jpg",
  "/images/moinho/linha-integrada.jpg",
  "/images/moinho/hero-planta.jpg",
];

export interface RenderableSection {
  id: string;
  type: string;
  variant: string;
  isVisible: boolean;
  data: unknown;
}

function renderSectionBlock(
  section: RenderableSection,
  dynamicData?: DynamicSectionsData,
  basePath = "",
) {
  if (!section.isVisible || !isRegisteredSectionType(section.type)) {
    return null;
  }

  const entry = SECTION_CATALOG[section.type];
  const variant = entry.variants.includes(section.variant) ? section.variant : "default";

  switch (section.type) {
    case "hero": {
      const parsed = heroDataSchema.safeParse(section.data);
      if (!parsed.success) return null;
      const d = parsed.data;
      const centered = variant === "centered";
      return (
        <section
          key={section.id}
          className="relative overflow-hidden border-b border-[#3E3739] bg-[#241F21] text-white"
        >
          {d.imageUrl ? (
            <div className="absolute inset-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={withBasePath(basePath, d.imageUrl)}
                alt={d.imageAlt ?? d.headline}
                className="h-full w-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#241F21] via-[#241F21]/85 to-[#241F21]/35" />
            </div>
          ) : null}

          <div
            className={`relative mx-auto flex min-h-[540px] max-w-7xl flex-col justify-center px-4 py-14 md:py-20 lg:px-6 ${centered ? "text-center" : ""}`}
          >
            <div className={`space-y-5 ${centered ? "mx-auto max-w-3xl" : "max-w-2xl"}`}>
              {d.eyebrow ? (
                <div
                  className={`inline-flex items-center gap-2 rounded-sm border border-[#3E3739] bg-[#2E282A] px-3 py-1 ${centered ? "mx-auto" : ""}`}
                >
                  <span className="h-2 w-2 rounded-full bg-[#F58321]" aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-white">
                    {d.eyebrow}
                  </span>
                </div>
              ) : null}
              <h1 className="font-display text-4xl font-bold uppercase leading-[1.06] tracking-tight text-white md:text-6xl">
                {d.headline}
              </h1>
              {d.subheadline ? (
                <p className="max-w-2xl text-base leading-relaxed text-[#F2F3F4] md:text-lg">
                  {d.subheadline}
                </p>
              ) : null}
              <div className={`flex flex-wrap gap-3 pt-2 ${centered ? "justify-center" : ""}`}>
                {d.primaryCta ? (
                  <Link
                    href={withBasePath(basePath, d.primaryCta.href)}
                    className="rounded border border-[#F58321] bg-[#F58321] px-6 py-3 text-sm font-semibold text-[#241F21] transition-opacity hover:opacity-90"
                  >
                    {d.primaryCta.label}
                  </Link>
                ) : null}
                {d.secondaryCta ? (
                  <Link
                    href={withBasePath(basePath, d.secondaryCta.href)}
                    className="rounded border border-[#3E3739] bg-[#2E282A] px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-[#F58321]"
                  >
                    {d.secondaryCta.label}
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </section>
      );
    }

    case "rich_text": {
      const parsed = richTextDataSchema.safeParse(section.data);
      if (!parsed.success) return null;
      const d = parsed.data;
      const safeHtml = sanitizeRichHtml(d.bodyHtml);
      return (
        <section key={section.id} className="border-b border-[#D4D6D9] bg-white px-4 py-14 lg:px-6">
          <div className={`mx-auto ${variant === "narrow" ? "max-w-3xl" : "max-w-5xl"} space-y-4`}>
            {d.heading ? (
              <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-[#241F21] md:text-4xl">
                {d.heading}
              </h2>
            ) : null}
            <div
              className="space-y-4 text-base leading-relaxed text-[#5C5C5C]"
              dangerouslySetInnerHTML={{ __html: safeHtml }}
            />
          </div>
        </section>
      );
    }

    case "image_text": {
      const parsed = imageTextDataSchema.safeParse(section.data);
      if (!parsed.success) return null;
      const d = parsed.data;
      return (
        <section
          key={section.id}
          className={`border-b border-[#D4D6D9] px-4 py-16 lg:px-6 ${variant === "highlight" ? "bg-[#F2F3F4]" : "bg-white"}`}
        >
          <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-12 md:items-center">
            <div
              className={`space-y-4 md:col-span-6 ${d.imagePosition === "left" ? "md:order-2" : ""}`}
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-[#A34C00]">
                Engenharia Aplicada
              </span>
              <h2 className="font-display text-3xl font-bold uppercase leading-tight text-[#241F21] md:text-4xl">
                {d.heading}
              </h2>
              <p className="whitespace-pre-line text-base leading-relaxed text-[#5C5C5C]">
                {d.body}
              </p>
              {d.cta ? (
                <Link
                  href={withBasePath(basePath, d.cta.href)}
                  className="mt-2 inline-block rounded border border-[#241F21] bg-[#241F21] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2E282A]"
                >
                  {d.cta.label}
                </Link>
              ) : null}
            </div>
            <div className={`md:col-span-6 ${d.imagePosition === "left" ? "md:order-1" : ""}`}>
              {d.imageUrl ? (
                <div className="overflow-hidden rounded-lg border border-[#D4D6D9] bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={withBasePath(basePath, d.imageUrl)}
                    alt={d.imageAlt ?? d.heading}
                    className="aspect-[16/10] w-full object-cover"
                    loading="lazy"
                  />
                </div>
              ) : (
                <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-[#D4D6D9] text-sm text-[#5C5C5C]">
                  Imagem oficial pendente
                </div>
              )}
            </div>
          </div>
        </section>
      );
    }

    case "features_grid": {
      const parsed = featuresGridDataSchema.safeParse(section.data);
      if (!parsed.success) return null;
      const d = parsed.data;
      return (
        <section
          key={section.id}
          className="border-b border-[#D4D6D9] bg-[#F2F3F4] px-4 py-16 lg:px-6"
        >
          <div className="mx-auto max-w-7xl space-y-8">
            <div className="max-w-2xl space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#A34C00]">
                Diferenciais Técnicos
              </span>
              <h2 className="font-display text-3xl font-bold uppercase text-[#241F21] md:text-4xl">
                {d.heading}
              </h2>
              {d.subheading ? <p className="text-sm text-[#5C5C5C]">{d.subheading}</p> : null}
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {d.items.map((item, idx) => (
                <article
                  key={`${item.title}-${idx}`}
                  className="rounded-lg border border-[#D4D6D9] bg-white p-6 transition-shadow hover:shadow-md"
                >
                  <div className="mb-3 h-1 w-10 bg-[#F58321]" />
                  <h3 className="text-lg font-semibold text-[#241F21]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5C5C5C]">{item.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case "products_grid": {
      const parsed = productsGridDataSchema.safeParse(section.data);
      if (!parsed.success) return null;
      const d = parsed.data;
      const items = (dynamicData?.products ?? [])
        .filter((p) => !d.categorySlug || p.category?.slug === d.categorySlug)
        .slice(0, d.maxItems);

      return (
        <section
          key={section.id}
          className="border-b border-[#D4D6D9] bg-white px-4 py-16 lg:px-6 lg:py-20"
        >
          <div className="mx-auto max-w-7xl space-y-10">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-2xl space-y-2">
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#A34C00]">
                  Catálogo Industrial
                </span>
                <h2 className="font-display text-3xl font-bold uppercase text-[#241F21] md:text-5xl">
                  {d.heading}
                </h2>
                {d.subheading ? <p className="text-sm text-[#5C5C5C]">{d.subheading}</p> : null}
              </div>
              {d.cta ? (
                <Link
                  href={withBasePath(basePath, d.cta.href)}
                  className="inline-flex items-center gap-2 self-start rounded border border-[#D4D6D9] bg-white px-5 py-2.5 text-sm font-semibold text-[#241F21] transition-colors hover:bg-[#F2F3F4]"
                >
                  <span>{d.cta.label}</span>
                  <span aria-hidden="true">→</span>
                </Link>
              ) : null}
            </div>

            {items.length > 0 ? (
              <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
                {items.map((product) => (
                  <article
                    key={product.id}
                    className="flex h-full flex-col justify-between overflow-hidden rounded-md border border-[#D4D6D9] bg-white transition-shadow hover:shadow-md"
                  >
                    <div>
                      <div className="aspect-[4/3] overflow-hidden bg-[#241F21]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={resolveProductCardImage(
                            product.slug,
                            basePath,
                            product.images?.[0]?.mediaAssetId,
                          )}
                          alt={product.images?.[0]?.mediaAsset?.altText ?? product.name}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      </div>
                      <div className="space-y-2 p-6">
                        {product.category ? (
                          <span className="block text-xs font-semibold uppercase tracking-wider text-[#A34C00]">
                            {product.category.name}
                          </span>
                        ) : null}
                        <h3 className="text-xl font-semibold text-[#241F21]">
                          <Link
                            href={withBasePath(basePath, `/equipamentos/${product.slug}`)}
                            className="transition-colors hover:text-[#A34C00]"
                          >
                            {product.name}
                          </Link>
                        </h3>
                        {product.summary ? (
                          <p className="text-sm leading-relaxed text-[#5C5C5C]">
                            {product.summary}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <footer className="border-t border-[#D4D6D9] px-6 py-4">
                      <Link
                        href={withBasePath(basePath, `/equipamentos/${product.slug}`)}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#241F21] transition-colors hover:text-[#A34C00]"
                      >
                        <span>Ver Detalhes</span>
                        <span aria-hidden="true">→</span>
                      </Link>
                    </footer>
                  </article>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      );
    }

    case "categories_grid": {
      const parsed = categoriesGridDataSchema.safeParse(section.data);
      if (!parsed.success) return null;
      const d = parsed.data;
      const cats = (dynamicData?.categories ?? []).slice(0, d.maxItems);
      return (
        <section
          key={section.id}
          className="border-b border-[#D4D6D9] bg-[#F2F3F4] px-4 py-16 lg:px-6"
        >
          <div className="mx-auto max-w-7xl space-y-8">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-2xl space-y-2">
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#A34C00]">
                  Portfólio de Soluções
                </span>
                <h2 className="font-display text-3xl font-bold uppercase text-[#241F21] md:text-4xl">
                  {d.heading}
                </h2>
                {d.subheading ? <p className="text-sm text-[#5C5C5C]">{d.subheading}</p> : null}
              </div>
              <Link
                href={withBasePath(basePath, "/equipamentos")}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#241F21] hover:text-[#A34C00]"
              >
                <span>Ver catálogo completo</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
            {cats.length > 0 ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {cats.map((cat) => (
                  <Link
                    key={cat.id}
                    href={withBasePath(
                      basePath,
                      `/equipamentos?categoria=${encodeURIComponent(cat.slug)}`,
                    )}
                    className="group flex flex-col justify-between gap-3 rounded-md border border-[#D4D6D9] bg-white p-6 transition-colors hover:border-[#F58321]"
                  >
                    <div className="space-y-1.5">
                      <h3 className="font-display text-2xl font-bold uppercase text-[#241F21] group-hover:text-[#A34C00]">
                        {cat.name}
                      </h3>
                      {cat.description ? (
                        <p className="text-sm leading-relaxed text-[#5C5C5C]">{cat.description}</p>
                      ) : null}
                    </div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#A34C00]">
                      {cat._count ? `${cat._count.products} equipamento(s) →` : "Explorar →"}
                    </span>
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      );
    }

    case "process_steps": {
      const parsed = processStepsDataSchema.safeParse(section.data);
      if (!parsed.success) return null;
      const d = parsed.data;
      return (
        <section
          key={section.id}
          className="border-b border-[#3E3739] bg-[#241F21] px-4 py-16 text-white lg:px-6"
        >
          <div className="mx-auto max-w-7xl space-y-8">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#F58321]">
                Fluxo de Engenharia
              </span>
              <h2 className="mt-1 font-display text-3xl font-bold uppercase text-white md:text-4xl">
                {d.heading}
              </h2>
            </div>
            <ol
              className={`grid gap-6 ${d.steps.length >= 4 ? "md:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-3"}`}
            >
              {d.steps.map((step, idx) => (
                <li
                  key={`${step.title}-${idx}`}
                  className="rounded-lg border border-[#3E3739] bg-[#2E282A] p-6"
                >
                  <span className="font-display text-2xl font-bold text-[#F58321] tabular-nums">
                    0{idx + 1}
                  </span>
                  <h3 className="mt-2 text-lg font-semibold text-white">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#B8B5B7]">{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      );
    }

    case "gallery": {
      const parsed = galleryDataSchema.safeParse(section.data);
      if (!parsed.success) return null;
      const d = parsed.data;
      return (
        <section key={section.id} className="border-b border-[#D4D6D9] bg-white px-4 py-14 lg:px-6">
          <div className="mx-auto max-w-7xl space-y-6">
            <h2 className="font-display text-3xl font-bold uppercase text-[#241F21]">
              {d.heading}
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {d.items.map((item, idx) => (
                <figure
                  key={`${item.imageUrl}-${idx}`}
                  className="overflow-hidden rounded-lg border border-[#D4D6D9] bg-white"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={withBasePath(basePath, item.imageUrl)}
                    alt={item.alt}
                    className="h-52 w-full object-cover"
                    loading="lazy"
                  />
                  {item.caption ? (
                    <figcaption className="p-3 text-xs text-[#5C5C5C]">{item.caption}</figcaption>
                  ) : null}
                </figure>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case "video": {
      const parsed = videoDataSchema.safeParse(section.data);
      if (!parsed.success) return null;
      const d = parsed.data;
      return (
        <section key={section.id} className="border-b border-[#D4D6D9] bg-white px-4 py-12 lg:px-6">
          <div className="mx-auto max-w-4xl space-y-3 rounded-lg border border-[#D4D6D9] bg-[#F2F3F4] p-6">
            <h2 className="font-display text-2xl font-bold uppercase text-[#241F21]">
              {d.heading}
            </h2>
            {d.description ? <p className="text-sm text-[#5C5C5C]">{d.description}</p> : null}
            <a
              href={d.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block rounded bg-[#241F21] px-4 py-2 text-sm font-semibold text-white"
            >
              Assistir vídeo
            </a>
          </div>
        </section>
      );
    }

    case "metrics": {
      const parsed = metricsDataSchema.safeParse(section.data);
      if (!parsed.success) return null;
      const d = parsed.data;
      const dark = variant === "dark";
      return (
        <section
          key={section.id}
          className={`border-b px-4 py-14 lg:px-6 ${dark ? "border-[#3E3739] bg-[#241F21] text-white" : "border-[#D4D6D9] bg-[#F2F3F4] text-[#241F21]"}`}
        >
          <div className="mx-auto max-w-7xl space-y-6">
            <h2 className="font-display text-3xl font-bold uppercase">{d.heading}</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {d.items.map((item, idx) => (
                <div
                  key={`${item.label}-${idx}`}
                  className={`rounded-lg border p-5 ${dark ? "border-[#3E3739] bg-[#2E282A]" : "border-[#D4D6D9] bg-white"}`}
                >
                  <p className="font-display text-4xl font-bold text-[#F58321] tabular-nums">
                    {item.value}
                  </p>
                  <p className="mt-1 text-sm font-semibold">{item.label}</p>
                  {item.note ? <p className="mt-1 text-xs opacity-75">{item.note}</p> : null}
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case "cta": {
      const parsed = ctaDataSchema.safeParse(section.data);
      if (!parsed.success) return null;
      const d = parsed.data;
      const accent = variant === "accent";
      return (
        <section
          key={section.id}
          className={`px-4 py-14 lg:px-6 ${accent ? "bg-[#F58321] text-[#241F21]" : "bg-[#241F21] text-white"}`}
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl space-y-2">
              <h2 className="font-display text-3xl font-bold uppercase tracking-tight md:text-4xl">
                {d.heading}
              </h2>
              {d.description ? <p className="text-base opacity-90">{d.description}</p> : null}
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href={withBasePath(basePath, d.primaryCta.href)}
                className={`rounded px-6 py-3 text-sm font-semibold ${accent ? "bg-[#241F21] text-white hover:bg-[#2E282A]" : "bg-[#F58321] text-[#241F21] hover:opacity-90"}`}
              >
                {d.primaryCta.label}
              </Link>
              {d.secondaryCta ? (
                <Link
                  href={withBasePath(basePath, d.secondaryCta.href)}
                  className="rounded border border-current px-6 py-3 text-sm font-semibold"
                >
                  {d.secondaryCta.label}
                </Link>
              ) : null}
            </div>
          </div>
        </section>
      );
    }

    case "faq": {
      const parsed = faqDataSchema.safeParse(section.data);
      if (!parsed.success) return null;
      const d = parsed.data;
      return (
        <section key={section.id} className="border-b border-[#D4D6D9] bg-white px-4 py-14 lg:px-6">
          <div className="mx-auto max-w-4xl space-y-6">
            <h2 className="font-display text-3xl font-bold uppercase text-[#241F21]">
              {d.heading}
            </h2>
            <dl className="space-y-4">
              {d.items.map((item, idx) => (
                <div
                  key={`${item.question}-${idx}`}
                  className="rounded-lg border border-[#D4D6D9] bg-[#F2F3F4] p-5"
                >
                  <dt className="font-semibold text-[#241F21]">{item.question}</dt>
                  <dd className="mt-2 text-sm leading-relaxed text-[#5C5C5C]">{item.answer}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      );
    }

    case "client_logos": {
      const parsed = clientLogosDataSchema.safeParse(section.data);
      if (!parsed.success || parsed.data.items.length === 0) return null;
      const d = parsed.data;
      return (
        <section key={section.id} className="border-b border-[#D4D6D9] bg-white px-4 py-10 lg:px-6">
          <div className="mx-auto max-w-7xl space-y-4">
            <h2 className="text-center font-display text-2xl font-bold uppercase text-[#241F21]">
              {d.heading}
            </h2>
            <div className="flex flex-wrap items-center justify-center gap-6">
              {d.items.map((item, idx) => (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  key={`${item.name}-${idx}`}
                  src={withBasePath(basePath, item.logoUrl)}
                  alt={item.name}
                  className="h-10 w-auto object-contain"
                  loading="lazy"
                />
              ))}
            </div>
          </div>
        </section>
      );
    }

    case "project_cases": {
      const parsed = projectCasesDataSchema.safeParse(section.data);
      if (!parsed.success) return null;
      const d = parsed.data;
      const items = (dynamicData?.projects ?? []).slice(0, d.maxItems);
      return (
        <section
          key={section.id}
          className="border-b border-[#D4D6D9] bg-[#F2F3F4] px-4 py-16 lg:px-6 lg:py-20"
        >
          <div className="mx-auto max-w-7xl space-y-10">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-2xl space-y-2">
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#A34C00]">
                  Aplicações Reais
                </span>
                <h2 className="font-display text-3xl font-bold uppercase text-[#241F21] md:text-5xl">
                  {d.heading}
                </h2>
                {d.subheading ? <p className="text-sm text-[#5C5C5C]">{d.subheading}</p> : null}
              </div>
              <Link
                href={withBasePath(basePath, "/projetos")}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#241F21] transition-colors hover:text-[#A34C00]"
              >
                <span>Conheça nossos projetos</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
            {items.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {items.map((project, idx) => (
                  <article
                    key={project.id}
                    className="overflow-hidden rounded-md border border-[#D4D6D9] bg-white"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-[#241F21]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={
                          project.coverImageId
                            ? withBasePath(basePath, `/api/media/${project.coverImageId}`)
                            : PROJECT_FALLBACKS[idx % PROJECT_FALLBACKS.length]
                        }
                        alt={project.title}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div className="space-y-2 p-6">
                      {project.clientSector ? (
                        <span className="block text-xs font-semibold uppercase tracking-wider text-[#A34C00]">
                          {project.clientSector}
                        </span>
                      ) : null}
                      <h3 className="text-xl font-semibold text-[#241F21]">
                        <Link
                          href={withBasePath(basePath, `/projetos/${project.slug}`)}
                          className="hover:text-[#A34C00]"
                        >
                          {project.title}
                        </Link>
                      </h3>
                      {project.summary ? (
                        <p className="text-sm leading-relaxed text-[#5C5C5C]">{project.summary}</p>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      );
    }

    case "articles_grid": {
      const parsed = articlesGridDataSchema.safeParse(section.data);
      if (!parsed.success) return null;
      const d = parsed.data;
      const items = (dynamicData?.articles ?? []).slice(0, d.maxItems);
      return (
        <section
          key={section.id}
          className="border-b border-[#D4D6D9] bg-white px-4 py-16 lg:px-6 lg:py-20"
        >
          <div className="mx-auto max-w-7xl space-y-10">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-2xl space-y-2">
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#A34C00]">
                  Base de Conhecimento
                </span>
                <h2 className="font-display text-3xl font-bold uppercase text-[#241F21] md:text-5xl">
                  {d.heading}
                </h2>
                {d.subheading ? <p className="text-sm text-[#5C5C5C]">{d.subheading}</p> : null}
              </div>
              {d.cta ? (
                <Link
                  href={withBasePath(basePath, d.cta.href)}
                  className="text-sm font-semibold text-[#241F21] underline hover:text-[#A34C00]"
                >
                  {d.cta.label}
                </Link>
              ) : null}
            </div>
            {items.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-3">
                {items.map((article) => (
                  <article
                    key={article.id}
                    className="overflow-hidden rounded-md border border-[#D4D6D9] bg-white"
                  >
                    <div className="aspect-[16/10] overflow-hidden border-b border-[#D4D6D9] bg-[#F2F3F4]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={resolveArticleCardImage(article.slug, basePath, article.coverImageId)}
                        alt={article.title}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div className="space-y-2 p-6">
                      <h3 className="text-lg font-semibold text-[#241F21]">
                        <Link
                          href={withBasePath(basePath, `/conteudos/${article.slug}`)}
                          className="hover:text-[#A34C00]"
                        >
                          {article.title}
                        </Link>
                      </h3>
                      {article.excerpt ? (
                        <p className="text-sm leading-relaxed text-[#5C5C5C]">{article.excerpt}</p>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      );
    }
  }
}

export function PageSectionsRenderer({
  sections,
  dynamicData,
  basePath = "",
}: {
  sections: RenderableSection[];
  dynamicData?: DynamicSectionsData;
  basePath?: string;
}) {
  return <>{sections.map((section) => renderSectionBlock(section, dynamicData, basePath))}</>;
}
