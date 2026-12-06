import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { optimizeUploadedImage } from "@/modules/media/optimize";

describe("media image optimization (Sharp)", () => {
  it("resizes oversized images to <= 2400px and strips EXIF metadata", async () => {
    const largePng = await sharp({
      create: {
        width: 3000,
        height: 1500,
        channels: 3,
        background: { r: 245, g: 131, b: 33 },
      },
    })
      .png()
      .toBuffer();

    const result = await optimizeUploadedImage(largePng, "image/png");
    const meta = await sharp(result.buffer).metadata();
    expect(meta.width).toBe(2400);
    expect(meta.height).toBe(1200);
    expect(meta.exif).toBeUndefined();
  });

  it("leaves PDF buffers untouched", async () => {
    const pdf = Buffer.from("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF");
    const result = await optimizeUploadedImage(pdf, "application/pdf");
    expect(result.buffer.equals(pdf)).toBe(true);
  });
});
