import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret } from "@/lib/security/crypto";

const KEY_A = "test-encryption-key-with-32-plus-chars";
const KEY_B = "other-encryption-key-with-32-plus-chars";

describe("AES-256-GCM authenticated encryption", () => {
  it("encrypts and decrypts secrets round-trip", () => {
    const cipher = encryptSecret("sk-test-secret-12345", KEY_A);
    expect(cipher.startsWith("v1:")).toBe(true);
    expect(cipher).not.toContain("sk-test-secret-12345");
    expect(decryptSecret(cipher, KEY_A)).toBe("sk-test-secret-12345");
  });

  it("rejects wrong keys and tampered ciphertext", () => {
    const cipher = encryptSecret("sk-test-secret-12345", KEY_A);
    expect(() => decryptSecret(cipher, KEY_B)).toThrow();
    expect(() => decryptSecret(`${cipher.slice(0, -4)}AAAA`, KEY_A)).toThrow();
  });
});
