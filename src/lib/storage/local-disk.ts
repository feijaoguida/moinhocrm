import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { StorageAdapter } from "@/lib/storage/types";

/**
 * Local disk storage adapter with strict root containment against path traversal.
 */
export class LocalDiskStorageAdapter implements StorageAdapter {
  private readonly rootDir: string;

  constructor(rootDir?: string) {
    this.rootDir = rootDir
      ? path.resolve(/*turbopackIgnore: true*/ rootDir)
      : path.join(/*turbopackIgnore: true*/ process.cwd(), ".storage");
  }

  private resolveSafePath(key: string): string {
    const cleaned = key.replace(/^\/+/, "");
    if (!cleaned || cleaned.includes("\0") || cleaned.includes("..")) {
      throw new Error("Invalid storage key.");
    }

    const target = path.resolve(/*turbopackIgnore: true*/ this.rootDir, cleaned);
    if (!target.startsWith(`${this.rootDir}${path.sep}`)) {
      throw new Error("Storage path traversal blocked.");
    }
    return target;
  }

  async put(key: string, data: Buffer, _contentType?: string): Promise<void> {
    void _contentType;
    const filePath = this.resolveSafePath(key);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, data);
  }

  async get(key: string): Promise<Buffer | null> {
    const filePath = this.resolveSafePath(key);
    try {
      return await readFile(filePath);
    } catch {
      return null;
    }
  }

  async delete(key: string): Promise<void> {
    const filePath = this.resolveSafePath(key);
    await rm(filePath, { force: true });
  }
}
