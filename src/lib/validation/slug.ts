const RESERVED_PAGE_SLUGS = new Set([
  "admin",
  "api",
  "_next",
  "sitemap.xml",
  "sitemap-xml",
  "robots.txt",
  "robots-txt",
  "favicon.ico",
  "favicon-ico",
]);

/**
 * Normalizes an arbitrary title or slug into a URL-safe lowercase kebab-case slug.
 * Strips Portuguese diacritics via NFKD normalization.
 */
export function normalizeSlug(input: string): string {
  const cleaned = input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/^\/+|\/+$/g, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return cleaned;
}

/**
 * Checks whether a slug collides with reserved application routes.
 */
export function isReservedPageSlug(slug: string): boolean {
  const raw = slug
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, "");
  const normalized = normalizeSlug(slug);
  return RESERVED_PAGE_SLUGS.has(raw) || RESERVED_PAGE_SLUGS.has(normalized);
}
