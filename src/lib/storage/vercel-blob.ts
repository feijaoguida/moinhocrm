import { BlobNotFoundError, del, get, put } from "@vercel/blob";
import type { StorageAdapter } from "@/lib/storage/types";

export interface VercelBlobStorageConfig {
  token?: string;
  storeId?: string;
  access?: "private" | "public";
}

function normalizeBlobKey(key: string): string {
  const cleaned = key.replace(/^\/+/, "");
  if (!cleaned || cleaned.includes("\0") || cleaned.split("/").includes("..")) {
    throw new Error("Invalid storage key.");
  }
  return cleaned;
}

function isStoreAccessMismatchError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  return (
    /cannot use (private|public) access on a (public|private) store/i.test(error.message) ||
    /(private|public) access.*(public|private) store/i.test(error.message)
  );
}

function isNotFoundError(error: unknown): boolean {
  return (
    error instanceof BlobNotFoundError ||
    (error as { name?: string } | null)?.name === "BlobNotFoundError"
  );
}

/**
 * Vercel Blob StorageAdapter supporting private and public Blob stores.
 */
export class VercelBlobStorageAdapter implements StorageAdapter {
  private readonly token?: string;
  private readonly storeId?: string;
  private resolvedAccess: "private" | "public";
  private readonly strictAccess: boolean;

  constructor(config: VercelBlobStorageConfig = {}) {
    this.token = config.token;
    this.storeId = config.storeId;
    this.resolvedAccess = config.access ?? "private";
    this.strictAccess = Boolean(config.access);
  }

  private getAuthOptions(): { token?: string; storeId?: string } {
    if (this.token) {
      return { token: this.token };
    }
    if (this.storeId) {
      return { storeId: this.storeId };
    }
    return {};
  }

  private flipAccess(): "private" | "public" {
    this.resolvedAccess = this.resolvedAccess === "private" ? "public" : "private";
    return this.resolvedAccess;
  }

  async put(key: string, data: Buffer, contentType?: string): Promise<void> {
    const cleanKey = normalizeBlobKey(key);
    const authOptions = this.getAuthOptions();
    const upload = (access: "private" | "public") =>
      put(cleanKey, data, {
        access,
        addRandomSuffix: false,
        allowOverwrite: true,
        ...(contentType ? { contentType } : {}),
        ...authOptions,
      });

    try {
      await upload(this.resolvedAccess);
    } catch (error) {
      if (!this.strictAccess && isStoreAccessMismatchError(error)) {
        await upload(this.flipAccess());
        return;
      }
      throw error;
    }
  }

  async get(key: string): Promise<Buffer | null> {
    const cleanKey = normalizeBlobKey(key);
    const authOptions = this.getAuthOptions();
    const fetchBlob = (access: "private" | "public") =>
      get(cleanKey, {
        access,
        ...authOptions,
      });

    let result;
    try {
      result = await fetchBlob(this.resolvedAccess);
    } catch (error) {
      if (!this.strictAccess && isStoreAccessMismatchError(error)) {
        try {
          result = await fetchBlob(this.flipAccess());
        } catch (retryError) {
          if (isNotFoundError(retryError)) {
            return null;
          }
          throw retryError;
        }
      } else if (isNotFoundError(error)) {
        return null;
      } else {
        throw error;
      }
    }

    if (!result || result.statusCode !== 200 || !result.stream) {
      return null;
    }

    const arrayBuffer = await new Response(result.stream).arrayBuffer();
    return Buffer.from(arrayBuffer);
  }

  async delete(key: string): Promise<void> {
    const cleanKey = normalizeBlobKey(key);
    const authOptions = this.getAuthOptions();
    try {
      await del(cleanKey, Object.keys(authOptions).length > 0 ? authOptions : undefined);
    } catch (error) {
      if (isNotFoundError(error)) {
        return;
      }
      throw error;
    }
  }
}
