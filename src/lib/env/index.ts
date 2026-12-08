import { z } from "zod";

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalUrl = z.preprocess(emptyToUndefined, z.string().url().optional());
const optionalSecret = z.preprocess(emptyToUndefined, z.string().min(32).optional());

export const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_ENV: z.enum(["local", "staging", "production"]).default("local"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  APP_ROOT_DOMAIN: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  DEFAULT_TENANT_HOST: z.string().min(1).default("localhost"),
  VERCEL_DOMAINS_MODE: z.enum(["mock", "live"]).default("mock"),
  VERCEL_API_TOKEN: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  VERCEL_PROJECT_ID: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  VERCEL_TEAM_ID: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  VERCEL: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  VERCEL_URL: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  VERCEL_BRANCH_URL: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  VERCEL_PROJECT_PRODUCTION_URL: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  DATABASE_URL: optionalUrl,
  STORAGE_PRISMA_DATABASE_URL: optionalUrl,
  STORAGE_POSTGRES_URL: optionalUrl,
  STORAGE_DATABASE_URL: optionalUrl,
  STORAGE_DATABASE_URL_POOLED: optionalUrl,
  JWT_SECRET: optionalSecret,
  AI_ENCRYPTION_KEY: optionalSecret,
  CRON_SECRET: optionalSecret,
  SMTP_HOST: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  SMTP_PORT: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(65535).optional()),
  SMTP_SECURE: z.preprocess(emptyToUndefined, z.enum(["true", "false"]).optional()),
  SMTP_USER: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  SMTP_PASS: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  SMTP_FROM: z.preprocess(emptyToUndefined, z.string().min(3).optional()),
  MEDIA_STORAGE_DRIVER: z.preprocess(
    emptyToUndefined,
    z.enum(["auto", "local", "s3", "vercel-blob"]).default("auto"),
  ),
  BLOB_READ_WRITE_TOKEN: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  BLOB_STORE_ID: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  BLOB_READ_WRITE_TOKEN_STORE_ID: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  VERCEL_BLOB_ACCESS: z.preprocess(emptyToUndefined, z.enum(["private", "public"]).optional()),
  S3_BUCKET: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  S3_REGION: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  S3_ENDPOINT: optionalUrl,
  S3_ACCESS_KEY_ID: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  S3_SECRET_ACCESS_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  S3_FORCE_PATH_STYLE: z.preprocess(emptyToUndefined, z.enum(["true", "false"]).optional()),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

/**
 * Validates and normalizes server environment variables from an explicit input map.
 */
export function parseServerEnv(input: Record<string, string | undefined>): ServerEnv {
  return serverEnvSchema.parse(input);
}

export type DatabaseUrlEnv = Pick<
  ServerEnv,
  | "NODE_ENV"
  | "DATABASE_URL"
  | "STORAGE_PRISMA_DATABASE_URL"
  | "STORAGE_POSTGRES_URL"
  | "STORAGE_DATABASE_URL"
  | "STORAGE_DATABASE_URL_POOLED"
>;

/**
 * Resolves the runtime database URL for Prisma Client.
 *
 * - In production (Vercel), prefers the pooled/storage URLs provisioned by Vercel Storage
 *   (`STORAGE_DATABASE_URL_POOLED`, `STORAGE_PRISMA_DATABASE_URL`, `STORAGE_DATABASE_URL`,
 *   `STORAGE_POSTGRES_URL`) before falling back to `DATABASE_URL`.
 * - Outside production (local development / tests), prefers `DATABASE_URL` first so local
 *   runs never accidentally connect to production `STORAGE_*` URLs when present in `.env`.
 */
export function resolveDatabaseUrl(env: DatabaseUrlEnv = getServerEnv()): string | undefined {
  if (env.NODE_ENV === "production") {
    return (
      env.STORAGE_DATABASE_URL_POOLED ??
      env.STORAGE_PRISMA_DATABASE_URL ??
      env.STORAGE_DATABASE_URL ??
      env.STORAGE_POSTGRES_URL ??
      env.DATABASE_URL
    );
  }

  return (
    env.DATABASE_URL ??
    env.STORAGE_DATABASE_URL_POOLED ??
    env.STORAGE_PRISMA_DATABASE_URL ??
    env.STORAGE_DATABASE_URL ??
    env.STORAGE_POSTGRES_URL
  );
}

/**
 * Resolves a direct (non-pooled) database URL for migrations and seed scripts.
 *
 * Outside production, prefers local `DATABASE_URL` first.
 * In production, prefers direct `STORAGE_*` URLs before `DATABASE_URL` or pooled URLs.
 */
export function resolveDirectDatabaseUrl(env: DatabaseUrlEnv = getServerEnv()): string | undefined {
  if (env.NODE_ENV === "production") {
    return (
      env.STORAGE_DATABASE_URL ??
      env.STORAGE_POSTGRES_URL ??
      env.STORAGE_PRISMA_DATABASE_URL ??
      env.DATABASE_URL ??
      env.STORAGE_DATABASE_URL_POOLED
    );
  }

  return (
    env.DATABASE_URL ??
    env.STORAGE_DATABASE_URL ??
    env.STORAGE_POSTGRES_URL ??
    env.STORAGE_PRISMA_DATABASE_URL ??
    env.STORAGE_DATABASE_URL_POOLED
  );
}

/**
 * Resolves the effective public base URL for links/UI, automatically falling back to Vercel
 * deployment URLs when APP_URL is still at the localhost default.
 */
export function resolveEffectiveAppUrl(
  env: Pick<ServerEnv, "APP_URL" | "VERCEL_PROJECT_PRODUCTION_URL" | "VERCEL_URL">,
): string {
  try {
    const parsed = new URL(env.APP_URL);
    const host = parsed.hostname.toLowerCase();
    if (host !== "localhost" && host !== "127.0.0.1") {
      return env.APP_URL;
    }
  } catch {
    // Fallback to Vercel system host below
  }

  const vercelHost = (env.VERCEL_PROJECT_PRODUCTION_URL ?? env.VERCEL_URL)
    ?.trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "");
  if (vercelHost) {
    return `https://${vercelHost}`;
  }

  return env.APP_URL;
}

/**
 * Returns validated server environment variables, caching outside test runs.
 */
export function getServerEnv(): ServerEnv {
  if (process.env.NODE_ENV !== "test" && cachedEnv) {
    return cachedEnv;
  }

  const parsed = parseServerEnv(process.env);

  if (parsed.NODE_ENV !== "test") {
    cachedEnv = parsed;
  }

  return parsed;
}
