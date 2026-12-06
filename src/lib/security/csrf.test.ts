import { describe, expect, it } from "vitest";
import { verifyCsrfOrigin } from "@/lib/security/csrf";

describe("verifyCsrfOrigin", () => {
  it("accepts matching Origin header", () => {
    const req = new Request("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "http://localhost:3000",
      },
    });

    expect(verifyCsrfOrigin(req)).toBe(true);
  });

  it("accepts matching Referer fallback when Origin is absent", () => {
    const req = new Request("http://localhost:3000/api/auth/logout", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        referer: "http://localhost:3000/admin",
      },
    });

    expect(verifyCsrfOrigin(req)).toBe(true);
  });

  it("rejects mismatched or missing Origin/Referer", () => {
    const crossOriginReq = new Request("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "https://evil.example",
      },
    });
    const missingHeadersReq = new Request("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: {
        host: "localhost:3000",
      },
    });

    expect(verifyCsrfOrigin(crossOriginReq)).toBe(false);
    expect(verifyCsrfOrigin(missingHeadersReq)).toBe(false);
  });
});
