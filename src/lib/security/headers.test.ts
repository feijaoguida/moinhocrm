import { describe, expect, it } from "vitest";
import { BASE_SECURITY_HEADERS } from "@/lib/security/headers";

describe("BASE_SECURITY_HEADERS", () => {
  it("includes CSP, nosniff, referrer-policy, frame-options, and permissions-policy", () => {
    const map = new Map(BASE_SECURITY_HEADERS.map((h) => [h.key, h.value]));

    expect(map.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
    expect(map.get("Content-Security-Policy")).toContain("default-src 'self'");
    expect(map.get("Content-Security-Policy")).toContain("https://www.googletagmanager.com");
    expect(map.get("Content-Security-Policy")).toContain("https://www.google-analytics.com");
    expect(map.get("X-Content-Type-Options")).toBe("nosniff");
    expect(map.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(map.get("X-Frame-Options")).toBe("DENY");
    expect(map.get("Permissions-Policy")).toBe("camera=(), microphone=(), geolocation=()");
  });
});
