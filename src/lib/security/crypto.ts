import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { getServerEnv } from "@/lib/env";

const ENCRYPTION_VERSION = "v1";

function deriveAes256Key(keyOverride?: string): Buffer {
  const rawKey = keyOverride ?? getServerEnv().AI_ENCRYPTION_KEY;
  if (!rawKey || rawKey.length < 32) {
    throw new Error("AI_ENCRYPTION_KEY is not configured or shorter than 32 characters.");
  }
  return createHash("sha256").update(rawKey).digest();
}

/**
 * Encrypts a sensitive string using AES-256-GCM authenticated encryption.
 */
export function encryptSecret(plaintext: string, keyOverride?: string): string {
  if (!plaintext) {
    throw new Error("Cannot encrypt an empty secret.");
  }

  const key = deriveAes256Key(keyOverride);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return [
    ENCRYPTION_VERSION,
    iv.toString("base64"),
    authTag.toString("base64"),
    ciphertext.toString("base64"),
  ].join(":");
}

/**
 * Decrypts an AES-256-GCM payload produced by encryptSecret.
 */
export function decryptSecret(encryptedPayload: string, keyOverride?: string): string {
  const parts = encryptedPayload.split(":");
  if (parts.length !== 4 || parts[0] !== ENCRYPTION_VERSION) {
    throw new Error("Invalid encrypted secret format.");
  }

  const key = deriveAes256Key(keyOverride);
  const iv = Buffer.from(parts[1], "base64");
  const authTag = Buffer.from(parts[2], "base64");
  const ciphertext = Buffer.from(parts[3], "base64");

  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);

  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return plaintext.toString("utf8");
}
