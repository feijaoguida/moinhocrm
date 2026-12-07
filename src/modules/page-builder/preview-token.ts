import { SignJWT, jwtVerify } from "jose";
import { getServerEnv } from "@/lib/env";

const PREVIEW_ISSUER = "rkspace";
const PREVIEW_AUDIENCE = "rkspace-preview";
const ACCEPTED_PREVIEW_ISSUERS = ["rkspace", "moinhocms"];
const ACCEPTED_PREVIEW_AUDIENCES = ["rkspace-preview", "moinhocms-preview"];
const PREVIEW_EXPIRATION = "10m";

export interface PreviewTokenPayload {
  userId: string;
  tenantId: string;
  pageId: string;
}

function getPreviewSecretKey(secretOverride?: string): Uint8Array {
  const secret = secretOverride ?? getServerEnv().JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET is not configured for preview tokens.");
  }
  return new TextEncoder().encode(secret);
}

/**
 * Signs a short-lived (10m) preview token scoped to a specific tenant and page.
 */
export async function signPreviewToken(
  payload: PreviewTokenPayload,
  secretOverride?: string,
): Promise<string> {
  const key = getPreviewSecretKey(secretOverride);

  return new SignJWT({
    tid: payload.tenantId,
    pid: payload.pageId,
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(PREVIEW_ISSUER)
    .setAudience(PREVIEW_AUDIENCE)
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(PREVIEW_EXPIRATION)
    .sign(key);
}

/**
 * Verifies a preview token and extracts its tenant and page scope.
 */
export async function verifyPreviewToken(
  token: string,
  secretOverride?: string,
): Promise<PreviewTokenPayload | null> {
  if (!token) {
    return null;
  }

  let key: Uint8Array;
  try {
    key = getPreviewSecretKey(secretOverride);
  } catch {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
      issuer: ACCEPTED_PREVIEW_ISSUERS,
      audience: ACCEPTED_PREVIEW_AUDIENCES,
    });

    if (
      typeof payload.sub !== "string" ||
      typeof payload.tid !== "string" ||
      typeof payload.pid !== "string"
    ) {
      return null;
    }

    return {
      userId: payload.sub,
      tenantId: payload.tid,
      pageId: payload.pid,
    };
  } catch {
    return null;
  }
}
