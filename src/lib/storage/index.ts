import { getServerEnv } from "@/lib/env";
import { LocalDiskStorageAdapter } from "@/lib/storage/local-disk";
import { S3StorageAdapter } from "@/lib/storage/s3";
import type { StorageAdapter } from "@/lib/storage/types";

let defaultAdapter: StorageAdapter | null = null;

/**
 * Returns the active storage adapter (local disk by default, or S3/R2 when MEDIA_STORAGE_DRIVER=s3).
 */
export function getStorageAdapter(): StorageAdapter {
  if (!defaultAdapter) {
    const env = getServerEnv();
    if (env.MEDIA_STORAGE_DRIVER === "s3" && env.S3_BUCKET) {
      defaultAdapter = new S3StorageAdapter({
        bucket: env.S3_BUCKET,
        region: env.S3_REGION ?? "auto",
        endpoint: env.S3_ENDPOINT,
        accessKeyId: env.S3_ACCESS_KEY_ID,
        secretAccessKey: env.S3_SECRET_ACCESS_KEY,
        forcePathStyle: env.S3_FORCE_PATH_STYLE === "true",
      });
    } else {
      defaultAdapter = new LocalDiskStorageAdapter();
    }
  }
  return defaultAdapter;
}
