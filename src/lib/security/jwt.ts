import { SignJWT, jwtVerify } from "jose";
import { getServerEnv } from "@/lib/env";

const JWT_ISSUER = "rkspace";
const JWT_AUDIENCE = "rkspace-admin";
const ACCEPTED_JWT_ISSUERS = ["rkspace", "moinhocms"];
const ACCEPTED_JWT_AUDIENCES = ["rkspace-admin", "moinhocms-admin"];
const ACCESS_TOKEN_EXPIRATION = "15m";

export interface AccessTokenPayload {
  userId: string;
  sessionId: string;
}

function resolveJwtSecretKey(secretOverride?: string): Uint8Array {
  const secret = secretOverride ?? getServerEnv().JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET is not configured or shorter than 32 characters.");
  }
  return new TextEncoder().encode(secret);
}

/**
 * Signs a short-lived HS256 access JWT bound to a persisted session.
 */
export async function signAccessToken(
  payload: AccessTokenPayload,
  secretOverride?: string,
): Promise<string> {
  const key = resolveJwtSecretKey(secretOverride);

  return new SignJWT({ sid: payload.sessionId })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_EXPIRATION)
    .sign(key);
}

/**
 * Verifies an access JWT using explicit algorithm, issuer, and audience checks.
 */
export async function verifyAccessToken(
  token: string,
  secretOverride?: string,
): Promise<AccessTokenPayload | null> {
  if (!token) {
    return null;
  }

  let key: Uint8Array;
  try {
    key = resolveJwtSecretKey(secretOverride);
  } catch {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
      issuer: ACCEPTED_JWT_ISSUERS,
      audience: ACCEPTED_JWT_AUDIENCES,
    });

    if (typeof payload.sub !== "string" || typeof payload.sid !== "string") {
      return null;
    }

    if (!payload.sub || !payload.sid) {
      return null;
    }

    return {
      userId: payload.sub,
      sessionId: payload.sid,
    };
  } catch {
    return null;
  }
}
