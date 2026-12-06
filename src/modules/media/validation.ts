import { randomUUID } from "node:crypto";
import path from "node:path";

export type AllowedMime = "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MiB
const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MiB

const MIME_TO_EXTENSIONS: Record<AllowedMime, readonly string[]> = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "application/pdf": [".pdf"],
};

const MIME_TO_DEFAULT_EXT: Record<AllowedMime, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

/**
 * Detects an allowed MIME type purely from binary magic bytes.
 * Explicitly blocks SVG and text/HTML payloads.
 */
export function detectMimeFromBuffer(buffer: Buffer): AllowedMime | null {
  if (buffer.length < 4) {
    return null;
  }

  // Reject SVG / XML / HTML text disguised as image
  const headAscii = buffer.subarray(0, Math.min(buffer.length, 256)).toString("utf8").trimStart();
  if (
    headAscii.startsWith("<svg") ||
    headAscii.startsWith("<?xml") ||
    headAscii.toLowerCase().startsWith("<!doctype html") ||
    headAscii.toLowerCase().startsWith("<html")
  ) {
    return null;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // WEBP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  // PDF: %PDF-
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "application/pdf";
  }

  return null;
}

export interface ValidatedUpload {
  mimeType: AllowedMime;
  sizeBytes: number;
  sanitizedOriginalName: string;
  extension: string;
}

/**
 * Validates file size, filename extension, and magic-byte MIME signature.
 */
export function validateUploadBuffer(filename: string, buffer: Buffer): ValidatedUpload {
  if (!buffer || buffer.length === 0) {
    throw new Error("Arquivo vazio.");
  }

  const baseName = path.basename(filename || "upload").replace(/[^\w.\- ]+/g, "_");
  const ext = path.extname(baseName).toLowerCase();

  if (ext === ".svg" || ext === ".html" || ext === ".htm") {
    throw new Error("Tipo de arquivo não permitido.");
  }

  const detectedMime = detectMimeFromBuffer(buffer);
  if (!detectedMime) {
    throw new Error("Formato de arquivo não suportado ou assinatura inválida.");
  }

  const allowedExtensions = MIME_TO_EXTENSIONS[detectedMime];
  if (ext && !allowedExtensions.includes(ext)) {
    throw new Error("Extensão do arquivo não corresponde ao conteúdo real.");
  }

  const maxBytes = detectedMime === "application/pdf" ? MAX_PDF_BYTES : MAX_IMAGE_BYTES;
  if (buffer.length > maxBytes) {
    throw new Error("Arquivo excede o tamanho máximo permitido.");
  }

  return {
    mimeType: detectedMime,
    sizeBytes: buffer.length,
    sanitizedOriginalName: baseName.slice(0, 180),
    extension: MIME_TO_DEFAULT_EXT[detectedMime],
  };
}

/**
 * Generates an unpredictable tenant-scoped storage key.
 */
export function buildTenantStorageKey(tenantId: string, extension: string): string {
  return `${tenantId}/${randomUUID()}.${extension}`;
}
