import { describe, expect, it } from "vitest";
import {
  getServerEnv,
  parseServerEnv,
  resolveDatabaseUrl,
  resolveDirectDatabaseUrl,
} from "@/lib/env";

describe("parseServerEnv", () => {
  it("applies safe defaults when optional variables are omitted", () => {
    const env = parseServerEnv({});

    expect(env.NODE_ENV).toBe("development");
    expect(env.APP_URL).toBe("http://localhost:3000");
    expect(env.DEFAULT_TENANT_HOST).toBe("localhost");
    expect(env.DATABASE_URL).toBeUndefined();
    expect(env.JWT_SECRET).toBeUndefined();
    expect(env.AI_ENCRYPTION_KEY).toBeUndefined();
  });

  it("treats empty strings in optional variables as undefined", () => {
    const env = parseServerEnv({
      DATABASE_URL: "",
      JWT_SECRET: "   ",
      AI_ENCRYPTION_KEY: "",
    });

    expect(env.DATABASE_URL).toBeUndefined();
    expect(env.JWT_SECRET).toBeUndefined();
    expect(env.AI_ENCRYPTION_KEY).toBeUndefined();
  });

  it("accepts a complete valid configuration", () => {
    const env = parseServerEnv({
      NODE_ENV: "production",
      APP_URL: "https://cms.moinhomaquinas.com.br",
      DEFAULT_TENANT_HOST: "cms.moinhomaquinas.com.br",
      DATABASE_URL: "postgresql://postgres:postgres@localhost:5438/moinhocms?schema=public",
      JWT_SECRET: "a".repeat(32),
      AI_ENCRYPTION_KEY: "b".repeat(32),
    });

    expect(env.NODE_ENV).toBe("production");
    expect(env.APP_URL).toBe("https://cms.moinhomaquinas.com.br");
    expect(env.DEFAULT_TENANT_HOST).toBe("cms.moinhomaquinas.com.br");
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
