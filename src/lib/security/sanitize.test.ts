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

  it("validates safe and unsafe href values", () => {
    expect(isSafeHref("/equipamentos")).toBe(true);
    expect(isSafeHref("https://example.com/a")).toBe(true);
    expect(isSafeHref("mailto:contato@moinho.local")).toBe(true);
    expect(isSafeHref("//evil.example")).toBe(false);
    expect(isSafeHref("javascript:alert(1)")).toBe(false);
    expect(isSafeHref("data:text/html,<script>")).toBe(false);
  });
});
