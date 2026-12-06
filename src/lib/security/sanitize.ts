const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "h2",
  "h3",
  "h4",
  "ul",
  "ol",
  "li",
  "blockquote",
  "a",
]);

const SELF_CLOSING_TAGS = new Set(["br"]);
const DANGEROUS_BLOCK_REGEX =
  /<(script|style|iframe|object|embed|svg|math|noscript|template)\b[^>]*>[\s\S]*?<\/\1>/gi;
const DANGEROUS_VOID_REGEX =
  /<(script|style|iframe|object|embed|svg|math|noscript|template|meta|link|base|form|input|button)\b[^>]*\/?>/gi;

/**
 * Validates that a link href uses safe relative paths or http(s)/mailto/tel schemes.
 */
export function isSafeHref(rawHref: string): boolean {
  const href = rawHref.trim();
  if (!href) {
    return false;
  }

  // Reject control chars or encoded whitespace tricks
  if (/[\u0000-\u001f\u007f]/.test(href)) {
    return false;
  }

  if (href.startsWith("/") && !href.startsWith("//")) {
    return true;
  }
  if (href.startsWith("#")) {
    return true;
  }

  try {
    const parsed = new URL(href);
    return (
      parsed.protocol === "http:" ||
      parsed.protocol === "https:" ||
      parsed.protocol === "mailto:" ||
      parsed.protocol === "tel:"
    );
  } catch {
    return false;
  }
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function sanitizeAnchorTag(rawAttrs: string): string {
  const hrefMatch =
    rawAttrs.match(/\bhref\s*=\s*"([^"]*)"/i) ??
    rawAttrs.match(/\bhref\s*=\s*'([^']*)'/i) ??
    rawAttrs.match(/\bhref\s*=\s*([^\s"'=<>`]+)/i);

  const rawHref = hrefMatch?.[1]?.trim() ?? "";
  if (!isSafeHref(rawHref)) {
    return "<a>";
  }

  const targetMatch =
    rawAttrs.match(/\btarget\s*=\s*"([^"]*)"/i) ?? rawAttrs.match(/\btarget\s*=\s*'([^']*)'/i);
  const isBlank = targetMatch?.[1]?.toLowerCase() === "_blank";

  const attrs = [`href="${escapeAttr(rawHref)}"`];
  if (isBlank) {
    attrs.push('target="_blank"', 'rel="noopener noreferrer"');
  }

  return `<a ${attrs.join(" ")}>`;
}

/**
 * Allowlist-based server-side HTML sanitizer for rich text fields.
 * Strips dangerous tags, event handlers, inline styles, and unsafe URL schemes.
 */
export function sanitizeRichHtml(input: string): string {
  if (!input) {
    return "";
  }

  let output = input.replace(/\u0000/g, "");
  output = output.replace(/<!--[\s\S]*?-->/g, "");
  output = output.replace(DANGEROUS_BLOCK_REGEX, "");
  output = output.replace(DANGEROUS_VOID_REGEX, "");

  output = output.replace(
    /<(\/?)([a-zA-Z0-9-]+)([^>]*)>/g,
    (_full, slash: string, rawTag: string, rawAttrs: string) => {
      const tag = rawTag.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) {
        return "";
      }

      if (slash === "/") {
        return SELF_CLOSING_TAGS.has(tag) ? "" : `</${tag}>`;
      }

      if (tag === "br") {
        return "<br />";
      }

      if (tag === "a") {
        return sanitizeAnchorTag(rawAttrs);
      }

      return `<${tag}>`;
    },
  );

  return output.trim();
}
