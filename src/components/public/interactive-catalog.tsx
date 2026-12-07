"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { buildWhatsappMessageUrl, ThemeIcon } from "@/components/public/theme-icons";
import { sanitizeRichHtml } from "@/lib/security/sanitize";
import { withBasePath } from "@/modules/tenants/reserved-slugs";
import { resolveProductFallbackImageUrl, type ThemeKey } from "@/modules/themes/registry";

export interface CatalogProductItem {
  id: string;
  name: string;
  slug: string;
  summary: string | null;
  descriptionSanitized?: string | null;
  application?: string | null;
  category: { id?: string; name: string; slug: string } | null;
  images?: Array<{ mediaAssetId: string; mediaAsset?: { altText: string | null } }>;
}

export interface CatalogCategoryItem {
  id: string;
  name: string;
  slug: string;
}

export function InteractiveCatalog({
  products,
  categories,
  basePath = "",
  themeKey = "aqua-clean",
  tenantSlug = "jcbebedouros",
  brandName = "JC Bebedouros",
  whatsappHref,
  breadcrumbLabel = "Produtos",
  heading = "Catálogo de soluções em bebedouros",
  subheading,
  searchPlaceholder = "Ex.: escola, igreja, empresa...",
  emptyTitle = "Nenhuma linha encontrada para esse filtro",
  emptyDescription = "Limpe a busca ou fale diretamente com nossa equipe para consultar modelos disponíveis.",
  specNote = "Especificações técnicas oficiais mediante consulta.",
}: {
  products: CatalogProductItem[];
  categories: CatalogCategoryItem[];
  basePath?: string;
  themeKey?: ThemeKey;
  tenantSlug?: string;
  brandName?: string;
  whatsappHref?: string | null;
  breadcrumbLabel?: string;
  heading?: string;
  subheading?: string;
  searchPlaceholder?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  specNote?: string;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>("todos");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [activeProduct, setActiveProduct] = useState<CatalogProductItem | null>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const params = new URLSearchParams(window.location.search);
      const catParam = params.get("cat") || params.get("categoria");
      if (catParam) {
        const normalized = catParam.trim().toLowerCase();
        const matched = categories.find(
          (c) => c.slug.toLowerCase() === normalized || c.name.toLowerCase() === normalized,
        );
        if (matched) {
          setSelectedCategory(matched.slug);
        }
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((item) => {
      const matchCat =
        selectedCategory === "todos" ||
        item.category?.slug === selectedCategory ||
        item.category?.name === selectedCategory;
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.summary ?? "").toLowerCase().includes(q) ||
        (item.application ?? "").toLowerCase().includes(q) ||
        (item.category?.name ?? "").toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [products, selectedCategory, searchTerm]);

  function getImageSrc(product: CatalogProductItem): string {
    const mediaAssetId = product.images?.[0]?.mediaAssetId;
    if (mediaAssetId) {
      return withBasePath(basePath, `/api/media/${mediaAssetId}`);
    }
    return resolveProductFallbackImageUrl(product.slug, themeKey, tenantSlug);
  }

  return (
    <>
      <section className="border-b border-[#DCE2F3] bg-[#F8FAFC] py-12">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 md:px-6">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-[#585F6C]">
            <Link href={withBasePath(basePath, "/")} className="hover:text-[#005BC0]">
              Início
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-[#0B2D6B]">{breadcrumbLabel}</span>
          </nav>

          <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
            <div className="flex flex-col gap-2 lg:col-span-7">
              <h1 className="font-display text-[32px] font-bold leading-[38px] tracking-[-0.5px] text-[#0B2D6B] md:text-[36px] md:leading-[44px]">
                {heading}
              </h1>
              {subheading ? (
                <p className="max-w-prose text-base leading-6 text-[#404754]">{subheading}</p>
              ) : null}
            </div>

            <div className="lg:col-span-5">
              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-semibold text-[#0B2D6B]">
                  Buscar por aplicação ou linha
                </span>
                <div className="relative flex items-center">
                  <span className="pointer-events-none absolute left-3 text-[#585F6C]">
                    <ThemeIcon name="search" className="h-5 w-5" />
                  </span>
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="w-full rounded-lg border border-[#C0C7D6] bg-white py-2.5 pl-10 pr-4 text-base text-[#151C27] placeholder:text-[#585F6C] focus:border-[#007BFF] focus:outline-none focus:ring-2 focus:ring-[#007BFF]/20"
                  />
                </div>
              </label>
            </div>
          </div>

          <div
            className="flex flex-wrap items-center gap-2 pt-1"
            role="tablist"
            aria-label="Filtrar por categoria"
          >
            <button
              type="button"
              onClick={() => setSelectedCategory("todos")}
              className={`rounded-full px-4 py-2 text-[13px] font-semibold transition-colors duration-150 ${
                selectedCategory === "todos"
                  ? "bg-[#0B2D6B] text-white"
                  : "border border-[#DCE2F3] bg-white text-[#0B2D6B] hover:bg-[#E6F4FF]"
              }`}
            >
              Todas as linhas
            </button>
            {categories.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`rounded-full px-4 py-2 text-[13px] font-semibold transition-colors duration-150 ${
                    active
                      ? "bg-[#0B2D6B] text-white"
                      : "border border-[#DCE2F3] bg-white text-[#0B2D6B] hover:bg-[#E6F4FF]"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-white py-12 md:py-16">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 md:px-6">
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((item) => {
                const waUrl = buildWhatsappMessageUrl(
                  whatsappHref,
                  `Olá! Vim pelo catálogo da ${brandName} e gostaria de informações sobre: ${item.name}.`,
                );
                return (
                  <article
                    key={item.id}
                    className="flex h-full flex-col justify-between overflow-hidden rounded-xl border border-[#DCE2F3] bg-white"
                  >
                    <div>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getImageSrc(item)}
                        alt={item.images?.[0]?.mediaAsset?.altText ?? item.name}
                        className="h-48 w-full object-cover"
                        loading="lazy"
                      />
                      <div className="flex flex-col gap-2 p-6">
                        {item.category ? (
                          <span className="inline-flex self-start rounded-full bg-[#E6F4FF] px-3 py-1 text-xs font-medium text-[#0B2D6B]">
                            {item.category.name}
                          </span>
                        ) : null}
                        <h2 className="text-xl font-semibold text-[#0B2D6B]">{item.name}</h2>
                        {item.summary ? (
                          <p className="text-base leading-6 text-[#404754]">{item.summary}</p>
                        ) : null}
                        <p className="text-sm leading-5 text-[#585F6C]">{specNote}</p>
                      </div>
                    </div>
                    <footer className="flex flex-wrap items-center gap-2 border-t border-[#DCE2F3] px-6 pb-6 pt-3">
                      <button
                        type="button"
                        onClick={() => setActiveProduct(item)}
                        className="inline-flex items-center justify-center rounded-lg bg-[#005BC0] px-4 py-2 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-[#0B2D6B]"
                      >
                        Ver ficha e orçamento
                      </button>
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#C0C7D6] px-3 py-2 text-[13px] font-semibold text-[#0B2D6B] transition-colors duration-150 hover:bg-[#E6F4FF]"
                      >
                        <ThemeIcon name="chat" className="h-4 w-4 text-[#15803D]" />
                        <span>WhatsApp</span>
                      </a>
                    </footer>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 rounded-xl border border-[#DCE2F3] bg-[#F8FAFC] p-8 text-center">
              <ThemeIcon name="search_off" className="h-9 w-9 text-[#585F6C]" />
              <p className="text-xl font-semibold text-[#0B2D6B]">{emptyTitle}</p>
              <p className="text-base text-[#404754]">{emptyDescription}</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("todos");
                  setSearchTerm("");
                }}
                className="rounded-lg bg-[#005BC0] px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-[#0B2D6B]"
              >
                Mostrar todas as linhas
              </button>
            </div>
          )}
        </div>
      </section>

      {activeProduct ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#151C27]/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-product-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveProduct(null);
          }}
        >
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col gap-6 overflow-y-auto rounded-xl border border-[#DCE2F3] bg-white p-6 md:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-[#DCE2F3] pb-4">
              <div className="flex flex-col gap-1">
                {activeProduct.category ? (
                  <span className="inline-flex self-start rounded-full bg-[#E6F4FF] px-3 py-1 text-xs font-medium text-[#0B2D6B]">
                    {activeProduct.category.name}
                  </span>
                ) : null}
                <h2
                  id="modal-product-title"
                  className="font-display text-2xl font-bold text-[#0B2D6B]"
                >
                  {activeProduct.name}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Fechar detalhes do produto"
                onClick={() => setActiveProduct(null)}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#DCE2F3] bg-[#F8FAFC] text-[#0B2D6B] hover:bg-[#E6F4FF]"
              >
                <ThemeIcon name="close" className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
              <div className="md:col-span-5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getImageSrc(activeProduct)}
                  alt={activeProduct.name}
                  className="h-56 w-full rounded-xl border border-[#DCE2F3] object-cover"
                />
              </div>
              <div className="flex flex-col gap-3 md:col-span-7">
                {activeProduct.descriptionSanitized ? (
                  <div
                    className="text-base leading-6 text-[#404754]"
                    dangerouslySetInnerHTML={{
                      __html: sanitizeRichHtml(activeProduct.descriptionSanitized),
                    }}
                  />
                ) : activeProduct.summary ? (
                  <p className="text-base leading-6 text-[#404754]">{activeProduct.summary}</p>
                ) : null}

                {activeProduct.application ? (
                  <div className="flex flex-col gap-1 rounded-xl border border-[#DCE2F3] bg-[#F8FAFC] p-4">
                    <p className="text-[13px] font-semibold text-[#0B2D6B]">
                      Aplicações recomendadas
                    </p>
                    <p className="text-sm leading-5 text-[#404754]">{activeProduct.application}</p>
                  </div>
                ) : null}

                <div className="flex flex-col gap-1 rounded-xl bg-[#E6F4FF] p-4">
                  <p className="text-[13px] font-semibold text-[#0B2D6B]">Ficha técnica oficial</p>
                  <p className="text-sm leading-5 text-[#404754]">
                    {specNote} Consulte nossa equipe para capacidade, medidas e opções disponíveis.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCE2F3] pt-4">
              <Link
                href={withBasePath(basePath, `/equipamentos/${activeProduct.slug}`)}
                className="text-[13px] font-semibold text-[#005BC0] hover:underline"
              >
                Abrir página técnica completa →
              </Link>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={buildWhatsappMessageUrl(
                    whatsappHref,
                    `Olá! Gostaria de solicitar orçamento e ficha técnica para: ${activeProduct.name}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-5 py-2.5 text-[15px] font-semibold text-white hover:opacity-90"
                >
                  <ThemeIcon name="chat" className="h-5 w-5" />
                  <span>Cotar no WhatsApp</span>
                </a>
                <Link
                  href={withBasePath(
                    basePath,
                    `/sobre-contato?produto=${encodeURIComponent(activeProduct.name)}#orcamento`,
                  )}
                  className="inline-flex items-center justify-center rounded-lg bg-[#005BC0] px-5 py-2.5 text-[15px] font-semibold text-white hover:bg-[#0B2D6B]"
                >
                  Solicitar orçamento
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
