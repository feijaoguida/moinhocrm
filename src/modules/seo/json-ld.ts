export function buildOrganizationJsonLd(input: {
  name: string;
  url: string;
  email?: string | null;
  phone?: string | null;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: input.name,
    url: input.url,
    ...(input.email ? { email: input.email } : {}),
    ...(input.phone ? { telephone: input.phone } : {}),
  };
}

export function buildWebSiteJsonLd(input: { name: string; url: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: input.name,
    url: input.url,
  };
}

export function buildWebPageJsonLd(input: {
  name: string;
  url: string;
  description?: string | null;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: input.name,
    url: input.url,
    ...(input.description ? { description: input.description } : {}),
  };
}

export function buildBreadcrumbJsonLd(items: readonly { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/**
 * Builds factual Product JSON-LD without inventing Offer, price, availability, or ratings.
 */
export function buildProductJsonLd(input: {
  name: string;
  url: string;
  description?: string | null;
  brandName?: string | null;
  categoryName?: string | null;
  imageUrls?: readonly string[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.name,
    url: input.url,
    ...(input.description ? { description: input.description } : {}),
    ...(input.brandName ? { brand: { "@type": "Brand", name: input.brandName } } : {}),
    ...(input.categoryName ? { category: input.categoryName } : {}),
    ...(input.imageUrls && input.imageUrls.length > 0 ? { image: input.imageUrls } : {}),
  };
}

export function buildArticleJsonLd(input: {
  headline: string;
  url: string;
  description?: string | null;
  publishedAt?: Date | null;
  updatedAt?: Date | null;
  publisherName?: string | null;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.headline,
    url: input.url,
    ...(input.description ? { description: input.description } : {}),
    ...(input.publishedAt ? { datePublished: input.publishedAt.toISOString() } : {}),
    ...(input.updatedAt ? { dateModified: input.updatedAt.toISOString() } : {}),
    ...(input.publisherName
      ? { publisher: { "@type": "Organization", name: input.publisherName } }
      : {}),
  };
}

/**
 * Serializes JSON-LD safely for inline <script type="application/ld+json">, escaping '<'.
 */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
