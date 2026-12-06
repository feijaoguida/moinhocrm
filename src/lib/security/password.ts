import { argon2Sync, randomBytes, timingSafeEqual } from "node:crypto";

const ARGON2_MEMORY_KIB = 19456;
const ARGON2_PASSES = 2;
const ARGON2_PARALLELISM = 1;
const ARGON2_TAG_LENGTH = 32;
const ARGON2_NONCE_BYTES = 16;

/**
 * Hashes a plaintext password using Argon2id (Node 24 native crypto) with OWASP parameters.
 */
export function hashPassword(plainPassword: string): string {
  if (!plainPassword) {
    throw new Error("Password cannot be empty.");
  }

  const nonce = randomBytes(ARGON2_NONCE_BYTES);
  const derived = argon2Sync("argon2id", {
    message: plainPassword,
    nonce,
    memory: ARGON2_MEMORY_KIB,
    passes: ARGON2_PASSES,
    parallelism: ARGON2_PARALLELISM,
    tagLength: ARGON2_TAG_LENGTH,
  });

  const nonceB64 = nonce.toString("base64");
  const hashB64 = derived.toString("base64");

  return `$argon2id$v=19$m=${ARGON2_MEMORY_KIB},t=${ARGON2_PASSES},p=${ARGON2_PARALLELISM}$${nonceB64}$${hashB64}`;
}

/**
 * Verifies a plaintext password against a stored Argon2id PHC string using constant-time comparison.
 */
export function verifyPassword(plainPassword: string, storedHash: string): boolean {
  if (!plainPassword || !storedHash) {
    return false;
  }

  const parts = storedHash.split("$");
  // Expected format: ["", "argon2id", "v=19", "m=...,t=...,p=...", "<nonce>", "<hash>"]
  if (parts.length !== 6 || parts[1] !== "argon2id" || parts[2] !== "v=19") {
    return false;
  }

  const paramEntries = parts[3].split(",");
  const paramMap = new Map<string, number>();
  for (const entry of paramEntries) {
    const [key, rawVal] = entry.split("=");
    const parsed = Number(rawVal);
    if (!key || !Number.isInteger(parsed) || parsed <= 0) {
      return false;
    }
    paramMap.set(key, parsed);
  }

  const memory = paramMap.get("m");
  const passes = paramMap.get("t");
  const parallelism = paramMap.get("p");
  if (!memory || !passes || !parallelism) {
    return false;
  }

  let nonce: Buffer;
  let expectedHash: Buffer;
  try {
    nonce = Buffer.from(parts[4], "base64");
    expectedHash = Buffer.from(parts[5], "base64");
  } catch {
    return false;
  }

  if (nonce.length === 0 || expectedHash.length === 0) {
    return false;
  }

  const derived = argon2Sync("argon2id", {
    message: plainPassword,
    nonce,
    memory,
    passes,
    parallelism,
    tagLength: expectedHash.length,
  });

  return timingSafeEqual(derived, expectedHash);
}
