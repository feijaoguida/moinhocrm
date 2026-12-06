import { describe, expect, it } from "vitest";
import { errorJson, okJson } from "@/lib/http/responses";

describe("http responses", () => {
  it("creates a JSON success response with custom status and headers", async () => {
    const response = okJson({ ok: true }, 201, { "X-Custom": "value" });

    expect(response.status).toBe(201);
    expect(response.headers.get("X-Custom")).toBe("value");
    await expect(response.json()).resolves.toEqual({ ok: true });
  });

  it("creates a standardized JSON error response with no-store cache header", async () => {
    const response = errorJson("INVALID_INPUT", "Dados invalidos", 422);

    expect(response.status).toBe(422);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "INVALID_INPUT",
        message: "Dados invalidos",
      },
    });
  });
});
