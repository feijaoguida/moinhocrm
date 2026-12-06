import { describe, expect, it } from "vitest";
import { detectMimeFromBuffer, validateUploadBuffer } from "@/modules/media/validation";

const PNG_HEADER = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
const JPEG_HEADER = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const WEBP_HEADER = Buffer.from("RIFF\x00\x00\x00\x00WEBP", "ascii");
const PDF_HEADER = Buffer.from("%PDF-1.7\n...", "ascii");

describe("media upload validation", () => {
  it("detects valid binary signatures for PNG, JPEG, WebP, and PDF", () => {
    expect(detectMimeFromBuffer(PNG_HEADER)).toBe("image/png");
    expect(detectMimeFromBuffer(JPEG_HEADER)).toBe("image/jpeg");
    expect(detectMimeFromBuffer(WEBP_HEADER)).toBe("image/webp");
    expect(detectMimeFromBuffer(PDF_HEADER)).toBe("application/pdf");

    const validated = validateUploadBuffer("foto-maquina.png", PNG_HEADER);
    expect(validated.mimeType).toBe("image/png");
    expect(validated.extension).toBe("png");
  });

  it("blocks SVG payloads and mismatched file extensions", () => {
    const svgBuffer = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script /></svg>');

    expect(detectMimeFromBuffer(svgBuffer)).toBeNull();
    expect(() => validateUploadBuffer("icon.svg", svgBuffer)).toThrow();
    expect(() => validateUploadBuffer("fake.png", svgBuffer)).toThrow();
    expect(() => validateUploadBuffer("wrong.jpg", PNG_HEADER)).toThrow();
  });

  it("rejects oversized files", () => {
    const oversizedImage = Buffer.concat([PNG_HEADER, Buffer.alloc(6 * 1024 * 1024)]);
    expect(() => validateUploadBuffer("huge.png", oversizedImage)).toThrow();
  });
});
