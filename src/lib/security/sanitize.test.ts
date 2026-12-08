import { describe, expect, it } from "vitest";
import { isSafeHref, sanitizeRichHtml } from "@/lib/security/sanitize";

describe("HTML sanitizer and href validation", () => {
  it("preserves safe semantic HTML and valid links", () => {
    const input =
      '<p>Texto <strong>importante</strong> com <a href="https://moinhomaquinas.com.br" target="_blank" onclick="alert(1)">link</a>.</p>';
    const output = sanitizeRichHtml(input);

    expect(output).toBe(
      '<p>Texto <strong>importante</strong> com <a href="https://moinhomaquinas.com.br" target="_blank" rel="noopener noreferrer">link</a>.</p>',
    );
  });

  it("strips scripts, iframes, event handlers, and javascript URLs", () => {
    const xss =
      '<script>alert(1)</script><p onmouseover="steal()">Oi</p><a href="javascript:alert(2)">X</a><iframe src="https://evil.test"></iframe>';
    const output = sanitizeRichHtml(xss);

    expect(output).not.toContain("<script");
    expect(output).not.toContain("<iframe");
    expect(output).not.toContain("onmouseover");
    expect(output).not.toContain("javascript:");
    expect(output).toContain("<p>Oi</p>");
  });

  it("neutralizes nested/obfuscated XSS, entity-encoded javascript URLs, and protocol-relative links", () => {
    const tricky = [
      '<p title=">"><img src=x onerror=alert(1)></p>',
      '<a href="&#106;&#97;&#118;&#97;&#115;&#99;&#114;&#105;&#112;&#116;:alert(1)">Click</a>',
      '<a href="//evil.test/phish" target="_blank">Phish</a>',
      "<svg><script>alert(3)</script></svg>",
      "<scr<script>ipt>alert(4)</scr</script>ipt>",
    ].join("");

    const output = sanitizeRichHtml(tricky);
    expect(output).not.toContain("<img");
    expect(output).not.toContain("onerror");
    expect(output).not.toContain("javascript:");
    expect(output).not.toContain("//evil.test");
    expect(output).not.toContain("<svg");
    expect(output).not.toContain("<script");
    expect(output).not.toContain("alert(3)");
    expect(output).toContain("<a>Click</a>");
  });

  it("validates safe and unsafe href values", () => {
    expect(isSafeHref("/equipamentos")).toBe(true);
    expect(isSafeHref("https://example.com/a")).toBe(true);
    expect(isSafeHref("mailto:contato@moinho.local")).toBe(true);
    expect(isSafeHref("//evil.example")).toBe(false);
    expect(isSafeHref("javascript:alert(1)")).toBe(false);
    expect(isSafeHref("data:text/html,<script>")).toBe(false);
  });
});
