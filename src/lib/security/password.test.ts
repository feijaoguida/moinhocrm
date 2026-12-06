import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/security/password";

describe("password hashing (Argon2id)", () => {
  it("hashes and verifies a valid password", () => {
    const hash = hashPassword("SenhaForte#2026");

    expect(hash.startsWith("$argon2id$v=19$")).toBe(true);
    expect(verifyPassword("SenhaForte#2026", hash)).toBe(true);
  });

  it("rejects an incorrect password", () => {
    const hash = hashPassword("SenhaForte#2026");

    expect(verifyPassword("SenhaErrada#2026", hash)).toBe(false);
  });

  it("rejects malformed or tampered hashes", () => {
    const hash = hashPassword("SenhaForte#2026");
    const tampered = `${hash.slice(0, -4)}AAAA`;

    expect(verifyPassword("SenhaForte#2026", tampered)).toBe(false);
    expect(verifyPassword("SenhaForte#2026", "not-a-hash")).toBe(false);
    expect(verifyPassword("", hash)).toBe(false);
  });
});
