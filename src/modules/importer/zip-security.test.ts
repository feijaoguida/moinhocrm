import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { AppDomainError } from "@/lib/http/route-errors";
import { extractSafeZipEntries, IMPORTER_LIMITS } from "@/modules/importer/zip-security";

describe("zip-security pre-decompression and safety checks", () => {
  it("extracts valid archive and strips single wrapper directory", () => {
    const zip = zipSync({
      "meu-site/site.json": strToU8('{"ok":true}'),
      "meu-site/assets/logo.png": new Uint8Array([137, 80, 78, 71]),
    });

    const entries = extractSafeZipEntries(zip);
    expect(entries.has("site.json")).toBe(true);
    expect(entries.has("assets/logo.png")).toBe(true);
  });

  it("rejects zip-slip traversal paths before inflation", () => {
    const zip = zipSync({
      "../../etc/passwd": strToU8("root:x:0:0:"),
    });

    expect(() => extractSafeZipEntries(zip)).toThrowError(AppDomainError);
    try {
      extractSafeZipEntries(zip);
    } catch (error) {
      expect((error as AppDomainError).code).toBe("ZIP_SLIP_DETECTED");
    }
  });

  it("rejects blocked executable/script extensions", () => {
    const zip = zipSync({
      "payload.php": strToU8("<?php echo 1;"),
    });

    try {
      extractSafeZipEntries(zip);
      expect.unreachable("Should have rejected .php");
    } catch (error) {
      expect(error).toBeInstanceOf(AppDomainError);
      expect((error as AppDomainError).code).toBe("DISALLOWED_ZIP_FILE");
    }
  });

  it("rejects archives exceeding maxEntries in pre-filter", () => {
    const files: Record<string, Uint8Array> = {};
    for (let i = 0; i <= IMPORTER_LIMITS.maxEntries; i += 1) {
      files[`f-${i}.txt`] = strToU8("a");
    }
    const zip = zipSync(files, { level: 0 });

    try {
      extractSafeZipEntries(zip);
      expect.unreachable("Should have rejected too many entries");
    } catch (error) {
      expect(error).toBeInstanceOf(AppDomainError);
      expect((error as AppDomainError).code).toBe("ZIP_TOO_MANY_ENTRIES");
    }
  });

  it("rejects single entry larger than maxEntryBytes before inflating", () => {
    const big = new Uint8Array(IMPORTER_LIMITS.maxEntryBytes + 1);
    const zip = zipSync({ "big.txt": big }, { level: 9 });

    try {
      extractSafeZipEntries(zip);
      expect.unreachable("Should have rejected oversized entry");
    } catch (error) {
      expect(error).toBeInstanceOf(AppDomainError);
      expect((error as AppDomainError).code).toBe("ZIP_ENTRY_TOO_LARGE");
    }
  });

  it("rejects high compression ratio zip bomb before inflating", () => {
    // 2 MB of zeros compresses down to a few KB (>50x ratio and >1 MB uncompressed)
    const zeros = new Uint8Array(2 * 1024 * 1024);
    const zip = zipSync({ "zeros.txt": zeros }, { level: 9 });

    try {
      extractSafeZipEntries(zip);
      expect.unreachable("Should have rejected zip bomb");
    } catch (error) {
      expect(error).toBeInstanceOf(AppDomainError);
      expect((error as AppDomainError).code).toBe("ZIP_BOMB_DETECTED");
    }
  });
});
