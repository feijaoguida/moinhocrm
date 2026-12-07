import { describe, expect, it } from "vitest";
import { APP_NAME, APP_SLUG } from "@/lib/app-info";

describe("app-info", () => {
  it("exposes expected application identifiers", () => {
    expect(APP_NAME).toBe("RKSpace");
    expect(APP_SLUG).toBe("rkspace");
  });
});
