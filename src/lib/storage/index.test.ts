import { describe, expect, it } from "vitest";
import { parseServerEnv } from "@/lib/env";
import { AppDomainError } from "@/lib/http/route-errors";
import { createStorageAdapter } from "@/lib/storage";
import { LocalDiskStorageAdapter } from "@/lib/storage/local-disk";
import { S3StorageAdapter } from "@/lib/storage/s3";
import { VercelBlobStorageAdapter } from "@/lib/storage/vercel-blob";

describe("createStorageAdapter", () => {
  it("uses LocalDiskStorageAdapter in development/test auto mode even when BLOB_READ_WRITE_TOKEN or BLOB_READ_WRITE_TOKEN_STORE_ID is present", () => {
    const devEnv = parseServerEnv({
      NODE_ENV: "development",
      BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_dev",
      BLOB_READ_WRITE_TOKEN_STORE_ID: "store_dev123",
    });
    expect(createStorageAdapter(devEnv)).toBeInstanceOf(LocalDiskStorageAdapter);

    const testEnv = parseServerEnv({
      NODE_ENV: "test",
      BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_test",
      BLOB_READ_WRITE_TOKEN_STORE_ID: "store_test123",
    });
    expect(createStorageAdapter(testEnv)).toBeInstanceOf(LocalDiskStorageAdapter);
  });

  it("uses VercelBlobStorageAdapter in auto mode locally when NODE_ENV=production and BLOB_READ_WRITE_TOKEN is set", () => {
    const env = parseServerEnv({
      NODE_ENV: "production",
      BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_prod",
    });
    expect(createStorageAdapter(env)).toBeInstanceOf(VercelBlobStorageAdapter);
  });

  it("uses VercelBlobStorageAdapter in auto mode on Vercel when only BLOB_READ_WRITE_TOKEN_STORE_ID is set", () => {
    const env = parseServerEnv({
      NODE_ENV: "production",
      VERCEL: "1",
      BLOB_READ_WRITE_TOKEN_STORE_ID: "store_oidc123",
    });
    expect(createStorageAdapter(env)).toBeInstanceOf(VercelBlobStorageAdapter);
  });

  it("uses VercelBlobStorageAdapter in auto mode on Vercel when BLOB_READ_WRITE_TOKEN is set", () => {
    const env = parseServerEnv({
      NODE_ENV: "production",
      VERCEL: "1",
      BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_prod",
    });
    expect(createStorageAdapter(env)).toBeInstanceOf(VercelBlobStorageAdapter);
  });

  it("uses S3StorageAdapter in auto mode on Vercel when S3_BUCKET is set without Blob token", () => {
    const env = parseServerEnv({
      NODE_ENV: "production",
      VERCEL: "1",
      S3_BUCKET: "rkspace-media",
    });
    expect(createStorageAdapter(env)).toBeInstanceOf(S3StorageAdapter);
  });

  it("throws STORAGE_MISCONFIGURED (503) on Vercel in auto mode when neither Blob nor S3 is configured", () => {
    const env = parseServerEnv({
      NODE_ENV: "production",
      VERCEL: "1",
    });

    try {
      createStorageAdapter(env);
      expect.unreachable("Expected createStorageAdapter to throw");
    } catch (error) {
      expect(error).toBeInstanceOf(AppDomainError);
      const domainError = error as AppDomainError;
      expect(domainError.code).toBe("STORAGE_MISCONFIGURED");
      expect(domainError.statusCode).toBe(503);
    }
  });

  it("throws STORAGE_MISCONFIGURED (503) when MEDIA_STORAGE_DRIVER=local on Vercel", () => {
    const env = parseServerEnv({
      NODE_ENV: "production",
      VERCEL: "1",
      MEDIA_STORAGE_DRIVER: "local",
    });

    expect(() => createStorageAdapter(env)).toThrowError(AppDomainError);
    try {
      createStorageAdapter(env);
    } catch (error) {
      const domainError = error as AppDomainError;
      expect(domainError.code).toBe("STORAGE_MISCONFIGURED");
      expect(domainError.statusCode).toBe(503);
    }
  });

  it("validates explicit vercel-blob and s3 drivers", () => {
    const missingBlobToken = parseServerEnv({
      NODE_ENV: "development",
      MEDIA_STORAGE_DRIVER: "vercel-blob",
    });
    expect(() => createStorageAdapter(missingBlobToken)).toThrowError(AppDomainError);

    const validDevBlob = parseServerEnv({
      NODE_ENV: "development",
      MEDIA_STORAGE_DRIVER: "vercel-blob",
      BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_explicit",
    });
    expect(createStorageAdapter(validDevBlob)).toBeInstanceOf(VercelBlobStorageAdapter);

    const missingS3Bucket = parseServerEnv({
      NODE_ENV: "production",
      MEDIA_STORAGE_DRIVER: "s3",
    });
    expect(() => createStorageAdapter(missingS3Bucket)).toThrowError(AppDomainError);
  });
});
