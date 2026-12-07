import Link from "next/link";
import {
  EmbeddedQuoteForm,
  HomeProductCardActions,
  HomeSegmentActionLink,
} from "@/components/public/embedded-quote-form";
import { InteractiveCatalog } from "@/components/public/interactive-catalog";
import { SegmentsTabs } from "@/components/public/segments-tabs";
import { buildWhatsappMessageUrl, ThemeIcon } from "@/components/public/theme-icons";
import { sanitizeRichHtml } from "@/lib/security/sanitize";
import { withBasePath } from "@/modules/tenants/reserved-slugs";
import { resolveProductFallbackImageUrl, type ThemeKey } from "@/modules/themes/registry";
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
  quoteFormDataSchema,
  richTextDataSchema,
  SECTION_CATALOG,
  segmentsShowcaseDataSchema,
  videoDataSchema,
} from "@/modules/page-builder/catalog";

export interface DynamicSectionsData {
  themeKey?: ThemeKey;
  tenantSlug?: string;
  siteSettings?: {
    brandName?: string;
    contactEmail?: string | null;
    contactPhone?: string | null;
    address?: string | null;
  };
  products?: Array<{
    id: string;
    name: string;
    slug: string;
    summary: string | null;
    descriptionSanitized?: string | null;
    application?: string | null;
    category: { id?: string; name: string; slug: string } | null;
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

function resolveProductCardImage(
  slug: string,
  basePath: string,
  themeKey: ThemeKey,
  tenantSlug?: string,
  mediaAssetId?: string,
): string {
  if (mediaAssetId) return withBasePath(basePath, `/api/media/${mediaAssetId}`);
  return resolveProductFallbackImageUrl(slug, themeKey, tenantSlug);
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

  const themeKey: ThemeKey = dynamicData?.themeKey ?? "industrial-default";
  const isAqua = themeKey === "aqua-clean";
  const brandName = dynamicData?.siteSettings?.brandName || "JC Bebedouros";
  const entry = SECTION_CATALOG[section.type];
  const variant = entry.variants.includes(section.variant) ? section.variant : "default";

  switch (section.type) {
    case "hero": {
      const parsed = heroDataSchema.safeParse(section.data);
      if (!parsed.success) return null;
      const d = parsed.data;
      if (isAqua || variant === "split") {
        return (
          <section
            key={section.id}
            id={d.sectionId || "inicio"}
            className="bg-[var(--theme-surface,#FFFFFF)] py-12 md:py-16"
          >
            <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 md:px-6 lg:grid-cols-12">
              <div className="flex flex-col gap-6 lg:col-span-6">
                {d.eyebrow ? (
                  <div className="inline-flex items-center gap-2 self-start rounded-full bg-[var(--theme-primary-container,#E6F4FF)] px-3 py-1.5 text-[var(--theme-on-primary-container,#0B2D6B)]">
                    <ThemeIcon
                      name="water_drop"
                      className="h-4 w-4 text-[var(--theme-accent,#007BFF)]"
                    />
                    <span className="text-[13px] font-semibold">{d.eyebrow}</span>
                  </div>
                ) : null}

                <h1 className="font-display text-[32px] font-bold leading-[38px] tracking-[-0.5px] text-[var(--theme-on-surface,#0B2D6B)] md:text-[48px] md:leading-[56px] md:tracking-[-0.75px]">
                  {d.headline}
                </h1>

                {d.subheadline ? (
                  <p className="max-w-prose text-lg leading-7 text-[var(--theme-text-secondary,#404754)]">
                    {d.subheadline}
                  </p>
                ) : null}

                <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center">
                  {d.primaryCta ? (
                    <Link
                      href={withBasePath(basePath, d.primaryCta.href)}
                      className="inline-flex items-center justify-center rounded-lg bg-[var(--theme-action,#005BC0)] px-6 py-3 text-[15px] font-semibold text-[var(--theme-on-action,#FFFFFF)] transition-colors duration-150 hover:bg-[var(--theme-primary,#0B2D6B)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-action,#005BC0)] focus-visible:ring-offset-2"
                    >
                      {d.primaryCta.label}
                    </Link>
                  ) : null}
                  {d.secondaryCta ? (
                    <Link
                      href={withBasePath(basePath, d.secondaryCta.href)}
                      className="inline-flex items-center justify-center rounded-lg border border-[var(--theme-outline,#C0C7D6)] bg-[var(--theme-surface,#FFFFFF)] px-6 py-3.5 text-[15px] font-semibold text-[var(--theme-on-surface,#0B2D6B)] transition-colors duration-150 hover:bg-[var(--theme-primary-container,#E6F4FF)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-action,#005BC0)] focus-visible:ring-offset-2"
                    >
                      {d.secondaryCta.label}
                    </Link>
                  ) : null}
                </div>
              </div>

              {d.imageUrl ? (
                <div className="lg:col-span-6">
                  <div className="rounded-xl border border-[#DCE2F3] bg-[#F8FAFC] p-4 md:p-6">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={withBasePath(basePath, d.imageUrl)}
                      alt={d.imageAlt ?? d.headline}
                      className="h-72 w-full rounded-lg object-cover sm:h-96"
                    />
                  </div>
                </div>
              ) : null}
            </div>
          </section>
        );
      }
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
      if (isAqua) {
        const isHighlight = variant === "highlight";
        const paragraphs = d.body
          .split(/\n\n+/)
          .map((p) => p.trim())
          .filter(Boolean);
        return (
          <section
            key={section.id}
            id={d.sectionId || (isHighlight ? undefined : "sobre")}
            className={`py-12 md:py-16 ${
              isHighlight ? "border-b border-[#DCE2F3] bg-[#F8FAFC]" : "bg-white"
            }`}
          >
            <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 md:px-6">
              {isHighlight ? (
                <nav
                  aria-label="Breadcrumb"
                  className="flex items-center gap-1.5 text-sm text-[#585F6C]"
                >
                  <Link href={withBasePath(basePath, "/")} className="hover:text-[#005BC0]">
                    Início
                  </Link>
                  <span aria-hidden="true">/</span>
                  <span className="font-medium text-[#0B2D6B]">Sobre a JC e Contato</span>
                </nav>
              ) : null}

              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                <div
                  className={`flex flex-col gap-4 lg:col-span-6 ${
                    d.imagePosition === "left" ? "lg:order-2" : ""
                  }`}
                >
                  {d.eyebrow ? (
                    isHighlight ? (
                      <span className="inline-flex self-start rounded-full bg-[#E6F4FF] px-3 py-1 text-xs font-medium text-[#0B2D6B]">
                        {d.eyebrow}
                      </span>
                    ) : (
                      <span className="text-[13px] font-semibold text-[#005BC0]">{d.eyebrow}</span>
                    )
                  ) : null}

                  {isHighlight ? (
                    <h1 className="font-display text-[28px] font-bold leading-[34px] tracking-[-0.25px] text-[#0B2D6B] md:text-[36px] md:leading-[44px] md:tracking-[-0.5px]">
                      {d.heading}
                    </h1>
                  ) : (
                    <h2 className="font-display text-[28px] font-bold leading-[34px] tracking-[-0.25px] text-[#0B2D6B] md:text-[36px] md:leading-[44px] md:tracking-[-0.5px]">
                      {d.heading}
                    </h2>
                  )}

                  {paragraphs.map((paragraph, pIdx) => (
                    <p key={pIdx} className="text-base leading-6 text-[#404754]">
                      {paragraph}
                    </p>
                  ))}

                  {d.cta ? (
                    <div className="pt-1">
                      <Link
                        href={withBasePath(basePath, d.cta.href)}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#0B2D6B] px-6 py-3 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#005BC0]"
                      >
                        {d.cta.label}
                      </Link>
                    </div>
                  ) : null}
                </div>

                <div className={`lg:col-span-6 ${d.imagePosition === "left" ? "lg:order-1" : ""}`}>
                  {d.imageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={withBasePath(basePath, d.imageUrl)}
                      alt={d.imageAlt ?? d.heading}
                      className="h-72 w-full rounded-xl border border-[#DCE2F3] object-cover sm:h-80"
                      loading="lazy"
                    />
                  ) : null}
                </div>
              </div>
            </div>
          </section>
        );
      }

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
      if (isAqua) {
        return (
          <section
            key={section.id}
            id={d.sectionId || "diferenciais"}
            className="bg-[var(--theme-primary-container,#E6F4FF)] py-12 md:py-16"
          >
            <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 md:px-6">
              <div className="flex max-w-2xl flex-col gap-2">
                <h2 className="font-display text-[28px] font-bold leading-[34px] tracking-[-0.25px] text-[var(--theme-on-primary-container,#0B2D6B)] md:text-[36px] md:leading-[44px] md:tracking-[-0.5px]">
                  {d.heading}
                </h2>
                {d.subheading ? (
                  <p className="text-base leading-6 text-[var(--theme-text-secondary,#404754)]">
                    {d.subheading}
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {d.items.map((item, idx) => (
                  <article
                    key={`${item.title}-${idx}`}
                    className="flex flex-col gap-2 rounded-xl border border-[var(--theme-outline-subtle,#DCE2F3)] bg-[var(--theme-surface,#FFFFFF)] p-6"
                  >
                    <header className="flex items-center gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--theme-primary-container,#E6F4FF)] text-[var(--theme-on-primary-container,#0B2D6B)]">
                        <ThemeIcon name={item.icon || "verified"} className="h-6 w-6" />
                      </div>
                      <h3 className="text-xl font-semibold text-[var(--theme-on-surface,#0B2D6B)]">
                        {item.title}
                      </h3>
                    </header>
                    <p className="text-base leading-6 text-[var(--theme-text-secondary,#404754)]">
                      {item.description}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        );
      }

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

      if (variant === "interactive_catalog") {
        return (
          <InteractiveCatalog
            key={section.id}
            products={dynamicData?.products ?? []}
            categories={dynamicData?.categories ?? []}
            basePath={basePath}
            themeKey={themeKey}
            tenantSlug={dynamicData?.tenantSlug}
            brandName={brandName}
            whatsappHref={dynamicData?.whatsappHref}
            breadcrumbLabel={d.breadcrumbLabel}
            heading={d.heading}
            subheading={d.subheading}
            searchPlaceholder={d.searchPlaceholder}
            emptyTitle={d.emptyTitle}
            emptyDescription={d.emptyDescription}
            specNote={d.specNote}
          />
        );
      }

      if (isAqua) {
        return (
          <section
            key={section.id}
            id={d.sectionId || "produtos"}
            className="bg-white py-12 md:py-16"
          >
            <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 md:px-6">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <div className="flex max-w-2xl flex-col gap-2">
                  <h2 className="font-display text-[28px] font-bold leading-[34px] tracking-[-0.25px] text-[#0B2D6B] md:text-[36px] md:leading-[44px] md:tracking-[-0.5px]">
                    {d.heading}
                  </h2>
                  {d.subheading ? (
                    <p className="text-base leading-6 text-[#404754]">{d.subheading}</p>
                  ) : null}
                </div>
                {d.cta ? (
                  <Link
                    href={withBasePath(basePath, d.cta.href)}
                    className="inline-flex items-center gap-1 text-[15px] font-semibold text-[#005BC0] transition-colors duration-150 hover:text-[#0B2D6B]"
                  >
                    <span>{d.cta.label}</span>
                    <ThemeIcon name="arrow_forward" className="h-4 w-4" />
                  </Link>
                ) : null}
              </div>

              {items.length > 0 ? (
                <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {items.map((product) => (
                    <article
                      key={product.id}
                      className="flex h-full flex-col justify-between gap-4 rounded-xl border border-[#DCE2F3] bg-white p-6"
                    >
                      <div className="flex flex-col gap-4">
                        <header className="flex flex-col gap-2">
                          {product.category ? (
                            <span className="inline-flex self-start rounded-full bg-[#E6F4FF] px-3 py-1 text-xs font-medium text-[#0B2D6B]">
                              {product.category.name}
                            </span>
                          ) : null}
                          <h3 className="text-xl font-semibold text-[#0B2D6B]">
                            <Link
                              href={withBasePath(basePath, `/equipamentos/${product.slug}`)}
                              className="hover:text-[#005BC0]"
                            >
                              {product.name}
                            </Link>
                          </h3>
                          <p className="text-sm leading-5 text-[#585F6C]">
                            {d.specNote ||
                              `Especificações técnicas conforme catálogo oficial da ${brandName}`}
                          </p>
                        </header>
                        {product.summary ? (
                          <p className="text-base leading-6 text-[#404754]">{product.summary}</p>
                        ) : null}
                      </div>
                      <HomeProductCardActions
                        quoteHref={withBasePath(basePath, "/#orcamento")}
                        productName={product.name}
                        brandName={brandName}
                        whatsappHref={dynamicData?.whatsappHref}
                        detailHref={withBasePath(basePath, `/equipamentos/${product.slug}`)}
                      />
                    </article>
                  ))}
                </div>
              ) : null}
            </div>
          </section>
        );
      }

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
                            themeKey,
                            dynamicData?.tenantSlug,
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
      if (isAqua) {
        if (dark) {
          return (
            <section
              key={section.id}
              className="bg-[var(--theme-primary,#0B2D6B)] py-6 text-[var(--theme-on-primary,#FFFFFF)]"
              aria-label={d.heading}
            >
              <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 sm:grid-cols-2 md:px-6 lg:grid-cols-4">
                {d.items.map((item, idx) => (
                  <div key={`${item.label}-${idx}`} className="flex items-center gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/10">
                      <ThemeIcon
                        name={item.icon || "workspace_premium"}
                        className="h-6 w-6 text-[var(--theme-accent,#25B8E8)]"
                      />
                    </div>
                    <div>
                      <p className="text-base font-semibold text-[var(--theme-on-primary,#FFFFFF)]">
                        {item.value}
                      </p>
                      <p className="text-sm opacity-80">{item.label}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        }

        return (
          <section key={section.id} className="border-b border-[#DCE2F3] bg-[#F8FAFC] pb-12 pt-4">
            <div className="mx-auto max-w-7xl space-y-6 px-4 md:px-6">
              {d.showHeading ? (
                <h2 className="font-display text-2xl font-bold text-[#0B2D6B]">{d.heading}</h2>
              ) : null}
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                {d.items.map((item, idx) => (
                  <div
                    key={`${item.label}-${idx}`}
                    className="flex flex-col gap-1 rounded-xl border border-[#DCE2F3] bg-white p-6"
                  >
                    <span className="font-display text-2xl font-bold text-[#005BC0]">
                      {item.value}
                    </span>
                    <p className="text-base font-semibold text-[#0B2D6B]">{item.label}</p>
                    {item.note ? <p className="text-sm text-[#404754]">{item.note}</p> : null}
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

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
      if (isAqua) {
        return (
          <section
            key={section.id}
            id={d.sectionId || "duvidas"}
            className="bg-[#F8FAFC] py-12 md:py-16"
          >
            <div className="mx-auto flex max-w-4xl flex-col gap-8 px-4 md:px-6">
              <div className="flex flex-col gap-2 text-center">
                <h2 className="font-display text-[28px] font-bold leading-[34px] tracking-[-0.25px] text-[#0B2D6B] md:text-[36px] md:leading-[44px] md:tracking-[-0.5px]">
                  {d.heading}
                </h2>
                {d.subheading ? (
                  <p className="text-base leading-6 text-[#404754]">{d.subheading}</p>
                ) : null}
              </div>

              <div className="flex flex-col gap-2">
                {d.items.map((item, idx) => (
                  <details
                    key={`${item.question}-${idx}`}
                    name="faq-group"
                    open={idx === 0}
                    className="group overflow-hidden rounded-xl border border-[#DCE2F3] bg-white"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-4 hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007BFF]">
                      <span className="text-base font-semibold text-[#0B2D6B]">
                        {item.question}
                      </span>
                      <ThemeIcon
                        name="expand_more"
                        className="h-5 w-5 shrink-0 text-[#005BC0] transition-transform duration-200 group-open:rotate-180"
                      />
                    </summary>
                    <div className="border-t border-[#DCE2F3] px-6 pb-4 pt-2">
                      <p className="text-base leading-6 text-[#404754]">{item.answer}</p>
                    </div>
                  </details>
                ))}
              </div>
            </div>
          </section>
        );
      }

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

    case "segments_showcase": {
      const parsed = segmentsShowcaseDataSchema.safeParse(section.data);
      if (!parsed.success) return null;
      const d = parsed.data;

      if (variant === "tabs") {
        return (
          <div key={section.id}>
            <section className="border-b border-[#DCE2F3] bg-[#F8FAFC] py-12">
              <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 md:px-6">
                <nav
                  aria-label="Breadcrumb"
                  className="flex items-center gap-1.5 text-sm text-[#585F6C]"
                >
                  <Link href={withBasePath(basePath, "/")} className="hover:text-[#005BC0]">
                    Início
                  </Link>
                  <span aria-hidden="true">/</span>
                  <span className="font-medium text-[#0B2D6B]">
                    {d.breadcrumbLabel || "Segmentos"}
                  </span>
                </nav>
                <div className="flex max-w-3xl flex-col gap-2">
                  <h1 className="font-display text-[28px] font-bold leading-[34px] tracking-[-0.25px] text-[#0B2D6B] md:text-[36px] md:leading-[44px] md:tracking-[-0.5px]">
                    {d.heading}
                  </h1>
                  {d.subheading ? (
                    <p className="text-base leading-6 text-[#404754]">{d.subheading}</p>
                  ) : null}
                </div>
                <SegmentsTabs
                  items={d.items}
                  basePath={basePath}
                  whatsappHref={dynamicData?.whatsappHref}
                  brandName={brandName}
                />
              </div>
            </section>
          </div>
        );
      }

      return (
        <section
          key={section.id}
          id={d.sectionId || "segmentos"}
          className={
            isAqua
              ? "bg-[#F8FAFC] py-12 md:py-16"
              : "border-b border-[#D4D6D9] bg-[#F2F3F4] px-4 py-16 lg:px-6"
          }
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 md:px-6">
            <div className="flex max-w-2xl flex-col gap-2">
              <h2
                className={
                  isAqua
                    ? "font-display text-[28px] font-bold leading-[34px] tracking-[-0.25px] text-[#0B2D6B] md:text-[36px] md:leading-[44px] md:tracking-[-0.5px]"
                    : "font-display text-3xl font-bold uppercase text-[#241F21] md:text-4xl"
                }
              >
                {d.heading}
              </h2>
              {d.subheading ? (
                <p
                  className={
                    isAqua ? "text-base leading-6 text-[#404754]" : "text-sm text-[#5C5C5C]"
                  }
                >
                  {d.subheading}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-4">
              {d.items.map((item) => {
                const segVal = item.segmentValue || item.label;
                return (
                  <article
                    key={item.key}
                    className={
                      isAqua
                        ? "flex h-full flex-col justify-between overflow-hidden rounded-xl border border-[#DCE2F3] bg-white"
                        : "flex h-full flex-col justify-between overflow-hidden rounded-lg border border-[#D4D6D9] bg-white"
                    }
                  >
                    <div>
                      {item.imageUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={withBasePath(basePath, item.imageUrl)}
                          alt={item.imageAlt || item.title}
                          className="h-44 w-full object-cover"
                          loading="lazy"
                        />
                      ) : null}
                      <div className="flex flex-col gap-2 p-6">
                        <div className="flex items-center gap-2">
                          <ThemeIcon
                            name={item.icon || "water_drop"}
                            className={`h-5 w-5 ${isAqua ? "text-[#005BC0]" : "text-[#A34C00]"}`}
                          />
                          <h3
                            className={`text-xl font-semibold ${
                              isAqua ? "text-[#0B2D6B]" : "text-[#241F21]"
                            }`}
                          >
                            {item.label}
                          </h3>
                        </div>
                        <p
                          className={`text-base leading-6 ${isAqua ? "text-[#404754]" : "text-[#5C5C5C]"}`}
                        >
                          {item.summary}
                        </p>
                      </div>
                    </div>
                    <div className="px-6 pb-6">
                      <HomeSegmentActionLink
                        href={withBasePath(basePath, "/#orcamento")}
                        segmentValue={segVal}
                        label={item.ctaLabel || `Orçamento para ${item.label.toLowerCase()}`}
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      );
    }

    case "quote_form": {
      const parsed = quoteFormDataSchema.safeParse(section.data);
      if (!parsed.success) return null;
      const d = parsed.data;
      const isContact = variant === "contact";
      const waMainHref = buildWhatsappMessageUrl(
        dynamicData?.whatsappHref,
        isContact
          ? `Olá! Gostaria de solicitar um orçamento com a ${brandName}.`
          : `Olá! Vim pelo site da ${brandName} e gostaria de solicitar um orçamento.`,
      );

      return (
        <section
          key={section.id}
          id={d.sectionId || "orcamento"}
          className="bg-white py-12 md:py-16"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-8 px-4 md:px-6 lg:grid-cols-12">
            <div className="flex flex-col gap-6 lg:col-span-5">
              <div className="flex flex-col gap-2">
                <h2 className="font-display text-[28px] font-bold leading-[34px] tracking-[-0.25px] text-[#0B2D6B] md:text-[36px] md:leading-[44px] md:tracking-[-0.5px]">
                  {d.heading}
                </h2>
                {d.description ? (
                  <p className="text-base leading-6 text-[#404754]">{d.description}</p>
                ) : null}
              </div>

              {isContact ? (
                <div className="flex flex-col gap-4 rounded-xl border border-[#DCE2F3] bg-[#F8FAFC] p-6">
                  <h3 className="text-xl font-semibold text-[#0B2D6B]">Canais de atendimento</h3>
                  <div className="flex items-start gap-2">
                    <ThemeIcon
                      name="location_on"
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#005BC0]"
                    />
                    <div>
                      <p className="text-[13px] font-semibold text-[#0B2D6B]">
                        {d.channels?.locationLabel || "Localização"}
                      </p>
                      <p className="text-sm text-[#404754]">
                        {dynamicData?.siteSettings?.address ||
                          d.channels?.locationText ||
                          "Trindade, Goiás (endereço completo editável antes da publicação)"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <ThemeIcon name="call" className="mt-0.5 h-5 w-5 shrink-0 text-[#005BC0]" />
                    <div>
                      <p className="text-[13px] font-semibold text-[#0B2D6B]">
                        {d.channels?.phoneLabel || "Telefone e WhatsApp"}
                      </p>
                      <p className="text-sm text-[#404754]">
                        {dynamicData?.siteSettings?.contactPhone ||
                          d.channels?.phoneText ||
                          "Configuração editável para o número oficial da empresa"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <ThemeIcon name="mail" className="mt-0.5 h-5 w-5 shrink-0 text-[#005BC0]" />
                    <div>
                      <p className="text-[13px] font-semibold text-[#0B2D6B]">
                        {d.channels?.emailLabel || "E-mail comercial"}
                      </p>
                      <p className="text-sm text-[#404754]">
                        {dynamicData?.siteSettings?.contactEmail ||
                          d.channels?.emailText ||
                          "Campo preparado para o e-mail oficial @jcbebedouro.com.br"}
                      </p>
                    </div>
                  </div>
                  <a
                    href={waMainHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#15803D] px-5 py-3 text-[15px] font-semibold text-white hover:opacity-90"
                  >
                    <ThemeIcon name="chat" className="h-5 w-5" />
                    <span>{d.whatsappLabel || "Iniciar conversa no WhatsApp"}</span>
                  </a>
                </div>
              ) : (
                <div className="flex flex-col gap-4 rounded-xl bg-[#E6F4FF] p-6">
                  <p className="text-base font-semibold text-[#0B2D6B]">
                    {d.calloutTitle || "Prefere atendimento direto?"}
                  </p>
                  <p className="text-sm leading-5 text-[#404754]">
                    {d.calloutDescription ||
                      "Clique abaixo para iniciar uma conversa no WhatsApp já identificada com sua solicitação."}
                  </p>
                  <a
                    href={waMainHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 self-start rounded-lg bg-[#15803D] px-5 py-3 text-[15px] font-semibold text-white transition-opacity duration-150 hover:opacity-90"
                  >
                    <ThemeIcon name="chat" className="h-5 w-5" />
                    <span>{d.whatsappLabel || "Falar no WhatsApp"}</span>
                  </a>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#DCE2F3] bg-[#F8FAFC] p-6 md:p-8 lg:col-span-7">
              <EmbeddedQuoteForm
                basePath={basePath}
                source={d.source || (isContact ? "sobre-contato-page" : "home-quote-form")}
                submitLabel={d.submitLabel || "Enviar solicitação de orçamento"}
                whatsappHref={dynamicData?.whatsappHref}
                brandName={brandName}
              />
            </div>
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
