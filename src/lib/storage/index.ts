import { getServerEnv, type ServerEnv } from "@/lib/env";
import { AppDomainError } from "@/lib/http/route-errors";
import { LocalDiskStorageAdapter } from "@/lib/storage/local-disk";
import { S3StorageAdapter } from "@/lib/storage/s3";
import type { StorageAdapter } from "@/lib/storage/types";
import { VercelBlobStorageAdapter } from "@/lib/storage/vercel-blob";

let defaultAdapter: StorageAdapter | null = null;

function resolveVercelBlobStoreId(env: ServerEnv): string | undefined {
  return env.BLOB_STORE_ID ?? env.BLOB_READ_WRITE_TOKEN_STORE_ID;
}

function hasVercelBlobCredentials(env: ServerEnv): boolean {
  return Boolean(env.BLOB_READ_WRITE_TOKEN || resolveVercelBlobStoreId(env));
}

function createS3Adapter(env: ServerEnv): S3StorageAdapter {
  if (!env.S3_BUCKET) {
    throw new AppDomainError(
      "STORAGE_MISCONFIGURED",
      "MEDIA_STORAGE_DRIVER=s3 exige a variável S3_BUCKET configurada.",
      503,
    );
  }

  return new S3StorageAdapter({
    bucket: env.S3_BUCKET,
    region: env.S3_REGION ?? "auto",
    endpoint: env.S3_ENDPOINT,
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    forcePathStyle: env.S3_FORCE_PATH_STYLE === "true",
  });
}

function createVercelBlobAdapter(env: ServerEnv): VercelBlobStorageAdapter {
  const storeId = resolveVercelBlobStoreId(env);
  if (!hasVercelBlobCredentials(env)) {
    throw new AppDomainError(
      "STORAGE_MISCONFIGURED",
      "MEDIA_STORAGE_DRIVER=vercel-blob exige BLOB_READ_WRITE_TOKEN ou BLOB_STORE_ID/BLOB_READ_WRITE_TOKEN_STORE_ID configurado.",
      503,
    );
  }

  return new VercelBlobStorageAdapter({
    token: env.BLOB_READ_WRITE_TOKEN,
    storeId,
    access: env.VERCEL_BLOB_ACCESS,
  });
}

/**
 * Instantiates the appropriate storage adapter for the provided environment configuration.
 */
export function createStorageAdapter(env: ServerEnv = getServerEnv()): StorageAdapter {
  if (env.MEDIA_STORAGE_DRIVER === "vercel-blob") {
    return createVercelBlobAdapter(env);
  }

  if (env.MEDIA_STORAGE_DRIVER === "s3") {
    return createS3Adapter(env);
  }

  if (env.MEDIA_STORAGE_DRIVER === "local") {
    if (env.VERCEL === "1") {
      throw new AppDomainError(
        "STORAGE_MISCONFIGURED",
        "MEDIA_STORAGE_DRIVER=local não é suportado no ambiente serverless da Vercel (sistema de arquivos somente leitura). Remova MEDIA_STORAGE_DRIVER=local e conecte um Vercel Blob Store (BLOB_READ_WRITE_TOKEN) ou configure MEDIA_STORAGE_DRIVER=s3.",
        503,
      );
    }
    return new LocalDiskStorageAdapter();
  }

  // MEDIA_STORAGE_DRIVER === "auto"
  const isServerlessOrProd = env.NODE_ENV === "production" || env.VERCEL === "1";
  if (isServerlessOrProd) {
    if (hasVercelBlobCredentials(env)) {
      return createVercelBlobAdapter(env);
    }
    if (env.S3_BUCKET) {
      return createS3Adapter(env);
    }
    if (env.VERCEL === "1") {
      throw new AppDomainError(
        "STORAGE_MISCONFIGURED",
        "Armazenamento de mídia não configurado para a Vercel. Conecte um Vercel Blob Store no painel da Vercel (BLOB_READ_WRITE_TOKEN) ou configure MEDIA_STORAGE_DRIVER=s3.",
        503,
      );
    }
  }

  return new LocalDiskStorageAdapter();
}

/**
 * Returns the active storage adapter (auto-resolved by environment unless explicitly set).
 */
export function getStorageAdapter(): StorageAdapter {
  if (process.env.NODE_ENV === "test") {
    return createStorageAdapter();
  }

  if (!defaultAdapter) {
    defaultAdapter = createStorageAdapter();
  }
  return defaultAdapter;
}
