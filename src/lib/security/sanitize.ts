import sanitizeHtml from "sanitize-html";

const ALLOWED_TAGS = [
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
];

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

/**
 * Allowlist-based HTML sanitizer powered by a real HTML parser (`sanitize-html`).
 * Strips dangerous tags, event handlers, inline styles, and unsafe URL schemes.
 */
export function sanitizeRichHtml(input: string): string {
  if (!input) {
    return "";
  }

  const cleaned = input.replace(/\u0000/g, "");

  return sanitizeHtml(cleaned, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ["href", "target", "rel"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: {
      a: ["http", "https", "mailto", "tel"],
    },
    allowProtocolRelative: false,
    disallowedTagsMode: "discard",
    nonTextTags: ["script", "style", "textarea", "option", "noscript", "template", "svg", "math"],
    transformTags: {
      a: (_tagName, attribs) => {
        const href = attribs.href?.trim() ?? "";
        if (!isSafeHref(href)) {
          return { tagName: "a", attribs: {} };
        }
        const nextAttribs: Record<string, string> = { href };
        if (attribs.target?.toLowerCase() === "_blank") {
          nextAttribs.target = "_blank";
          nextAttribs.rel = "noopener noreferrer";
        }
        return { tagName: "a", attribs: nextAttribs };
      },
    },
  }).trim();
}
