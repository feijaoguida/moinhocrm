import { unzipSync } from "fflate";
import { AppDomainError } from "@/lib/http/route-errors";

export const IMPORTER_LIMITS = {
  maxZipBytes: 50 * 1024 * 1024, // 50 MB
  maxEntries: 500,
  maxEntryBytes: 10 * 1024 * 1024, // 10 MB
  maxTotalUncompressedBytes: 120 * 1024 * 1024, // 120 MB
  maxCompressionRatio: 50,
} as const;

const BLOCKED_EXTENSIONS = new Set([
  ".exe",
  ".dll",
  ".bat",
  ".cmd",
  ".sh",
  ".ps1",
  ".vbs",
  ".msi",
  ".php",
  ".phtml",
  ".phar",
  ".py",
  ".rb",
  ".pl",
  ".cgi",
  ".env",
]);

function isIgnoredSystemEntry(entryPath: string): boolean {
  const lower = entryPath.toLowerCase();
  return (
    lower.startsWith("__macosx/") ||
    lower === "__macosx" ||
    lower.endsWith("/.ds_store") ||
    lower === ".ds_store" ||
    lower.endsWith("/thumbs.db") ||
    lower === "thumbs.db"
  );
}

function validateRelativeZipPath(rawPath: string): string {
  if (!rawPath || rawPath.includes("\0") || rawPath.includes("\\")) {
    throw new AppDomainError(
      "UNSAFE_ZIP_PATH",
      `Caminho inválido encontrado no .zip: "${rawPath}".`,
      400,
    );
  }
  if (rawPath.startsWith("/") || /^[A-Za-z]:/.test(rawPath)) {
    throw new AppDomainError(
      "UNSAFE_ZIP_PATH",
      `Caminho absoluto não permitido no .zip: "${rawPath}".`,
      400,
    );
  }

  const trimmed = rawPath.replace(/\/+$/, "");
  if (!trimmed) return "";

  const segments = trimmed.split("/");
  for (const seg of segments) {
    if (!seg || seg === "." || seg === "..") {
      throw new AppDomainError(
        "ZIP_SLIP_DETECTED",
        `Caminho inseguro (zip-slip) detectado no .zip: "${rawPath}".`,
        400,
      );
    }
  }

  const normalized = segments.join("/");
  const dotIdx = normalized.lastIndexOf(".");
  if (dotIdx >= 0) {
    const ext = normalized.slice(dotIdx).toLowerCase();
    if (BLOCKED_EXTENSIONS.has(ext)) {
      throw new AppDomainError(
        "DISALLOWED_ZIP_FILE",
        `Tipo de arquivo bloqueado por segurança dentro do .zip: "${normalized}".`,
        400,
      );
    }
  }

  return normalized;
}

/**
 * Safely inflates a ZIP archive with anti zip-slip, anti zip-bomb, and dangerous file checks.
 * Automatically strips a single common wrapper directory (e.g. `site-export/site.json` -> `site.json`).
 */
export function extractSafeZipEntries(zipBytes: Uint8Array): Map<string, Uint8Array> {
  if (zipBytes.byteLength === 0) {
    throw new AppDomainError("EMPTY_ZIP", "O arquivo .zip enviado está vazio.", 400);
  }
  if (zipBytes.byteLength > IMPORTER_LIMITS.maxZipBytes) {
    throw new AppDomainError(
      "ZIP_TOO_LARGE",
      `O pacote .zip excede o limite de ${Math.round(IMPORTER_LIMITS.maxZipBytes / (1024 * 1024))} MB.`,
      400,
    );
  }

  let entryCount = 0;
  let declaredTotalBytes = 0;
  let filterError: AppDomainError | null = null;

  let unzipped: Record<string, Uint8Array>;
  try {
    unzipped = unzipSync(zipBytes, {
      filter(file) {
        if (filterError) {
          return false;
        }
        if (isIgnoredSystemEntry(file.name)) {
          return false;
        }

        entryCount += 1;
        if (entryCount > IMPORTER_LIMITS.maxEntries) {
          filterError = new AppDomainError(
            "ZIP_TOO_MANY_ENTRIES",
            `O pacote .zip possui mais arquivos que o limite de ${IMPORTER_LIMITS.maxEntries}.`,
            400,
          );
          return false;
        }

        try {
          const clean = validateRelativeZipPath(file.name);
          if (!clean || file.name.endsWith("/")) {
            return false;
          }
        } catch (err) {
          filterError =
            err instanceof AppDomainError
              ? err
              : new AppDomainError("UNSAFE_ZIP_PATH", "Caminho inseguro no .zip.", 400);
          return false;
        }

        if (file.originalSize > IMPORTER_LIMITS.maxEntryBytes) {
          filterError = new AppDomainError(
            "ZIP_ENTRY_TOO_LARGE",
            `O arquivo "${file.name}" excede o limite individual de 10 MB.`,
            400,
          );
          return false;
        }

        declaredTotalBytes += file.originalSize;
        if (declaredTotalBytes > IMPORTER_LIMITS.maxTotalUncompressedBytes) {
          filterError = new AppDomainError(
            "ZIP_BOMB_DETECTED",
            "O tamanho descomprimido excede o limite de segurança de 120 MB.",
            400,
          );
          return false;
        }

        const declaredRatio =
          zipBytes.byteLength > 0 ? declaredTotalBytes / zipBytes.byteLength : 0;
        if (
          declaredTotalBytes > 1024 * 1024 &&
          declaredRatio > IMPORTER_LIMITS.maxCompressionRatio
        ) {
          filterError = new AppDomainError(
            "ZIP_BOMB_DETECTED",
            "Taxa de compressão suspeita detectada no pacote .zip.",
            400,
          );
          return false;
        }

        return true;
      },
    });
  } catch {
    throw new AppDomainError("INVALID_ZIP", "Não foi possível ler o arquivo .zip enviado.", 400);
  }

  if (filterError) {
    throw filterError;
  }

  const keys = Object.keys(unzipped);
  if (keys.length > IMPORTER_LIMITS.maxEntries) {
    throw new AppDomainError(
      "ZIP_TOO_MANY_ENTRIES",
      `O pacote .zip possui mais arquivos (${keys.length}) que o limite de ${IMPORTER_LIMITS.maxEntries}.`,
      400,
    );
  }

  const rawFiles: Array<{ path: string; bytes: Uint8Array }> = [];
  let totalUncompressed = 0;

  for (const rawKey of keys) {
    // Skip directory entries cleanly while still validating path segments
    const isDir = rawKey.endsWith("/");
    if (isIgnoredSystemEntry(rawKey)) {
      continue;
    }

    const cleanPath = validateRelativeZipPath(rawKey);
    if (!cleanPath || isDir) {
      continue;
    }

    const bytes = unzipped[rawKey];
    if (bytes.byteLength > IMPORTER_LIMITS.maxEntryBytes) {
      throw new AppDomainError(
        "ZIP_ENTRY_TOO_LARGE",
        `O arquivo "${cleanPath}" excede o limite individual de 10 MB.`,
        400,
      );
    }

    totalUncompressed += bytes.byteLength;
    if (totalUncompressed > IMPORTER_LIMITS.maxTotalUncompressedBytes) {
      throw new AppDomainError(
        "ZIP_BOMB_DETECTED",
        "O tamanho descomprimido excede o limite de segurança de 120 MB.",
        400,
      );
    }

    rawFiles.push({ path: cleanPath, bytes });
  }

  const ratio = zipBytes.byteLength > 0 ? totalUncompressed / zipBytes.byteLength : 0;
  if (totalUncompressed > 1024 * 1024 && ratio > IMPORTER_LIMITS.maxCompressionRatio) {
    throw new AppDomainError(
      "ZIP_BOMB_DETECTED",
      "Taxa de compressão suspeita detectada no pacote .zip.",
      400,
    );
  }

  if (rawFiles.length === 0) {
    throw new AppDomainError("EMPTY_ZIP", "Nenhum arquivo válido encontrado dentro do .zip.", 400);
  }

  // Strip single common wrapper folder (e.g. `meu-site/site.json` -> `site.json`)
  const topSegments = new Set(rawFiles.map((f) => f.path.split("/")[0]));
  const hasRootManifest = rawFiles.some((f) => f.path === "site.json" || f.path === "index.html");
  const onlyNestedPaths = rawFiles.every((f) => f.path.includes("/"));
  const singleTopDir = topSegments.size === 1 ? Array.from(topSegments)[0] : null;
  const shouldStripWrapper =
    !hasRootManifest &&
    onlyNestedPaths &&
    singleTopDir &&
    singleTopDir !== "assets" &&
    singleTopDir !== "images";

  const result = new Map<string, Uint8Array>();
  for (const item of rawFiles) {
    const finalPath = shouldStripWrapper ? item.path.slice(singleTopDir.length + 1) : item.path;
    result.set(finalPath, item.bytes);
  }

  return result;
}
