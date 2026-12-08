import { describe, expect, it } from "vitest";
import {
  getServerEnv,
  parseServerEnv,
  resolveDatabaseUrl,
  resolveDirectDatabaseUrl,
  resolveEffectiveAppUrl,
} from "@/lib/env";

describe("parseServerEnv", () => {
  it("applies safe defaults when optional variables are omitted", () => {
    const env = parseServerEnv({});

    expect(env.NODE_ENV).toBe("development");
    expect(env.APP_ENV).toBe("local");
    expect(env.APP_URL).toBe("http://localhost:3000");
    expect(env.APP_ROOT_DOMAIN).toBeUndefined();
    expect(env.DEFAULT_TENANT_HOST).toBe("localhost");
    expect(env.VERCEL_DOMAINS_MODE).toBe("mock");
    expect(env.VERCEL_API_TOKEN).toBeUndefined();
    expect(env.VERCEL_PROJECT_ID).toBeUndefined();
    expect(env.VERCEL_TEAM_ID).toBeUndefined();
    expect(env.DATABASE_URL).toBeUndefined();
    expect(env.JWT_SECRET).toBeUndefined();
    expect(env.AI_ENCRYPTION_KEY).toBeUndefined();
    expect(env.MEDIA_STORAGE_DRIVER).toBe("auto");
    expect(env.BLOB_READ_WRITE_TOKEN).toBeUndefined();
    expect(env.BLOB_STORE_ID).toBeUndefined();
    expect(env.BLOB_READ_WRITE_TOKEN_STORE_ID).toBeUndefined();
    expect(env.VERCEL_BLOB_ACCESS).toBeUndefined();
    expect(env.VERCEL).toBeUndefined();
  });

  it("accepts vercel-blob and storage environment variables", () => {
    const env = parseServerEnv({
      VERCEL: "1",
      MEDIA_STORAGE_DRIVER: "vercel-blob",
      BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_token_123",
      BLOB_STORE_ID: "store_direct_123",
      BLOB_READ_WRITE_TOKEN_STORE_ID: "store_rw_123",
      VERCEL_BLOB_ACCESS: "public",
    });

    expect(env.VERCEL).toBe("1");
    expect(env.MEDIA_STORAGE_DRIVER).toBe("vercel-blob");
    expect(env.BLOB_READ_WRITE_TOKEN).toBe("vercel_blob_rw_token_123");
    expect(env.BLOB_STORE_ID).toBe("store_direct_123");
    expect(env.BLOB_READ_WRITE_TOKEN_STORE_ID).toBe("store_rw_123");
    expect(env.VERCEL_BLOB_ACCESS).toBe("public");
  });

  it("treats empty strings in optional variables as undefined", () => {
    const env = parseServerEnv({
      APP_ROOT_DOMAIN: " ",
      VERCEL_API_TOKEN: "",
      VERCEL_PROJECT_ID: "",
      VERCEL_TEAM_ID: "",
      DATABASE_URL: "",
      JWT_SECRET: "   ",
      AI_ENCRYPTION_KEY: "",
    });

    expect(env.APP_ROOT_DOMAIN).toBeUndefined();
    expect(env.VERCEL_API_TOKEN).toBeUndefined();
    expect(env.VERCEL_PROJECT_ID).toBeUndefined();
    expect(env.VERCEL_TEAM_ID).toBeUndefined();
    expect(env.DATABASE_URL).toBeUndefined();
    expect(env.JWT_SECRET).toBeUndefined();
    expect(env.AI_ENCRYPTION_KEY).toBeUndefined();
    expect(env.MEDIA_STORAGE_DRIVER).toBe("auto");
    expect(env.BLOB_READ_WRITE_TOKEN).toBeUndefined();
    expect(env.BLOB_STORE_ID).toBeUndefined();
    expect(env.BLOB_READ_WRITE_TOKEN_STORE_ID).toBeUndefined();
    expect(env.VERCEL_BLOB_ACCESS).toBeUndefined();
    expect(env.VERCEL).toBeUndefined();
  });

  it("accepts vercel-blob and storage environment variables", () => {
    const env = parseServerEnv({
      VERCEL: "1",
      MEDIA_STORAGE_DRIVER: "vercel-blob",
      BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_token_123",
      BLOB_STORE_ID: "store_direct_123",
      BLOB_READ_WRITE_TOKEN_STORE_ID: "store_rw_123",
      VERCEL_BLOB_ACCESS: "public",
    });

    expect(env.VERCEL).toBe("1");
    expect(env.MEDIA_STORAGE_DRIVER).toBe("vercel-blob");
    expect(env.BLOB_READ_WRITE_TOKEN).toBe("vercel_blob_rw_token_123");
    expect(env.BLOB_STORE_ID).toBe("store_direct_123");
    expect(env.BLOB_READ_WRITE_TOKEN_STORE_ID).toBe("store_rw_123");
    expect(env.VERCEL_BLOB_ACCESS).toBe("public");
  });

  it("accepts a complete valid configuration", () => {
    const env = parseServerEnv({
      NODE_ENV: "production",
      APP_ENV: "production",
      APP_URL: "https://cms.moinhomaquinas.com.br",
      APP_ROOT_DOMAIN: "sistemasaas.com.br",
      DEFAULT_TENANT_HOST: "cms.moinhomaquinas.com.br",
      VERCEL_DOMAINS_MODE: "live",
      VERCEL_API_TOKEN: "vercel_tok_123",
      VERCEL_PROJECT_ID: "prj_123",
      VERCEL_TEAM_ID: "team_123",
      DATABASE_URL: "postgresql://postgres:postgres@localhost:5438/moinhocms?schema=public",
      JWT_SECRET: "a".repeat(32),
      AI_ENCRYPTION_KEY: "b".repeat(32),
    });

    expect(env.NODE_ENV).toBe("production");
    expect(env.APP_ENV).toBe("production");
    expect(env.APP_URL).toBe("https://cms.moinhomaquinas.com.br");
    expect(env.APP_ROOT_DOMAIN).toBe("sistemasaas.com.br");
    expect(env.DEFAULT_TENANT_HOST).toBe("cms.moinhomaquinas.com.br");
    expect(env.VERCEL_DOMAINS_MODE).toBe("live");
    expect(env.VERCEL_API_TOKEN).toBe("vercel_tok_123");
    expect(env.VERCEL_PROJECT_ID).toBe("prj_123");
    expect(env.VERCEL_TEAM_ID).toBe("team_123");
    expect(env.DATABASE_URL).toContain("5438/moinhocms");
    expect(env.JWT_SECRET).toHaveLength(32);
    expect(env.AI_ENCRYPTION_KEY).toHaveLength(32);
  });

  it("rejects an invalid APP_URL", () => {
    expect(() =>
      parseServerEnv({
        APP_URL: "not-a-valid-url",
      }),
    ).toThrow();
  });

  it("rejects a short JWT_SECRET", () => {
    expect(() =>
      parseServerEnv({
        JWT_SECRET: "too-short",
      }),
    ).toThrow();
  });
});

describe("getServerEnv", () => {
  it("reads and validates process.env in test mode", () => {
    const env = getServerEnv();
    expect(env.NODE_ENV).toBe("test");
  });
});

describe("resolveDatabaseUrl & resolveDirectDatabaseUrl", () => {
  const localUrl = "postgresql://postgres:postgres@localhost:5438/moinhocms?schema=public";
  const prodDirectUrl = "postgres://user:pass@db.prisma.io:5432/postgres?sslmode=require";
  const prodPooledUrl = "postgres://user:pass@pooled.db.prisma.io:5432/postgres?sslmode=require";

  it("prefers local DATABASE_URL in development even when STORAGE_* vars exist", () => {
    const env = parseServerEnv({
      NODE_ENV: "development",
      DATABASE_URL: localUrl,
      STORAGE_DATABASE_URL: prodDirectUrl,
      STORAGE_DATABASE_URL_POOLED: prodPooledUrl,
    });

    expect(resolveDatabaseUrl(env)).toBe(localUrl);
    expect(resolveDirectDatabaseUrl(env)).toBe(localUrl);
  });

  it("prefers pooled STORAGE_DATABASE_URL_POOLED at runtime in production", () => {
    const env = parseServerEnv({
      NODE_ENV: "production",
      STORAGE_PRISMA_DATABASE_URL: prodDirectUrl,
      STORAGE_POSTGRES_URL: prodDirectUrl,
      STORAGE_DATABASE_URL: prodDirectUrl,
      STORAGE_DATABASE_URL_POOLED: prodPooledUrl,
    });

    expect(resolveDatabaseUrl(env)).toBe(prodPooledUrl);
    expect(resolveDirectDatabaseUrl(env)).toBe(prodDirectUrl);
  });

  it("falls back to STORAGE_PRISMA_DATABASE_URL when pooled URL is absent in production", () => {
    const env = parseServerEnv({
      NODE_ENV: "production",
      STORAGE_PRISMA_DATABASE_URL: prodDirectUrl,
    });

    expect(resolveDatabaseUrl(env)).toBe(prodDirectUrl);
    expect(resolveDirectDatabaseUrl(env)).toBe(prodDirectUrl);
  });
});

describe("resolveEffectiveAppUrl", () => {
  it("falls back to VERCEL_PROJECT_PRODUCTION_URL when APP_URL is localhost default", () => {
    const env = parseServerEnv({
      NODE_ENV: "production",
      VERCEL_PROJECT_PRODUCTION_URL: "moinhocrm.vercel.app",
    });
    expect(resolveEffectiveAppUrl(env)).toBe("https://moinhocrm.vercel.app");

    const explicit = parseServerEnv({
      NODE_ENV: "production",
      APP_URL: "https://sistemasaas.com.br",
      VERCEL_PROJECT_PRODUCTION_URL: "moinhocrm.vercel.app",
    });
    expect(resolveEffectiveAppUrl(explicit)).toBe("https://sistemasaas.com.br");
  });
});
