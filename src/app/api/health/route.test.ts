import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/health/route";

describe("GET /api/health", () => {
  it("returns 200 with ok status and no-store cache control", async () => {
    const response = await GET();
    const body = (await response.json()) as {
      status: string;
      app: string;
      timestamp: string;
    };

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(body.status).toBe("ok");
    expect(body.app).toBe("moinhocms");
    expect(Number.isNaN(Date.parse(body.timestamp))).toBe(false);
  });
});
