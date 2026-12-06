import { describe, expect, it } from "vitest";
import { normalizeHostname } from "@/modules/domains/hostname";

describe("normalizeHostname", () => {
  it("lowercases and strips port and trailing dot", () => {
    expect(normalizeHostname("  MoinhoMaquinas.COM.BR.:3000  ")).toBe("moinhomaquinas.com.br");
    expect(normalizeHostname("MoinhoMaquinas.COM.BR.")).toBe("moinhomaquinas.com.br");
    expect(normalizeHostname("localhost:3000")).toBe("localhost");
  });

  it("rejects empty or malformed hostnames", () => {
    expect(normalizeHostname("")).toBeNull();
    expect(normalizeHostname("   ")).toBeNull();
    expect(normalizeHostname(null)).toBeNull();
    expect(normalizeHostname("bad host.com")).toBeNull();
    expect(normalizeHostname("example.com/path")).toBeNull();
    expect(normalizeHostname("example.com:abc")).toBeNull();
    expect(normalizeHostname("example.com:3000.")).toBeNull();
    expect(normalizeHostname("-invalid.com")).toBeNull();
  });
});
