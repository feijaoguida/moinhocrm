export interface BuildRobotsTxtInput {
  baseOrigin: string;
  allowSearchIndexing: boolean;
  allowOaiSearchBot: boolean;
  allowGptBot: boolean;
}

/**
 * Generates robots.txt rules per tenant with independent OAI-SearchBot and GPTBot controls.
 */
export function buildRobotsTxt(input: BuildRobotsTxtInput): string {
  const lines: string[] = [];

  lines.push("User-agent: *");
  if (input.allowSearchIndexing) {
    lines.push("Allow: /");
    lines.push("Disallow: /admin");
    lines.push("Disallow: /api");
    lines.push("Disallow: /preview");
  } else {
    lines.push("Disallow: /");
  }

  lines.push("");
  lines.push("User-agent: OAI-SearchBot");
  if (input.allowSearchIndexing && input.allowOaiSearchBot) {
    lines.push("Allow: /");
    lines.push("Disallow: /admin");
    lines.push("Disallow: /api");
    lines.push("Disallow: /preview");
  } else {
    lines.push("Disallow: /");
  }

  lines.push("");
  lines.push("User-agent: GPTBot");
  if (input.allowGptBot) {
    lines.push("Allow: /");
    lines.push("Disallow: /admin");
    lines.push("Disallow: /api");
    lines.push("Disallow: /preview");
  } else {
    lines.push("Disallow: /");
  }

  if (input.allowSearchIndexing) {
    lines.push("");
    lines.push(`Sitemap: ${input.baseOrigin}/sitemap.xml`);
  }

  lines.push("");
  return lines.join("\n");
}
