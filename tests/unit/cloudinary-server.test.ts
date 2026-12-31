import { describe, expect, it } from "vitest";
import {
  hasValidImageMagicBytes,
  MAX_PROFILE_PHOTO_BYTES,
  signCloudinaryParams,
  validateProfilePhoto,
} from "@/lib/cloudinary/server";

const JPEG_HEADER = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);

const PNG_HEADER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);

const WEBP_HEADER = Buffer.concat([
  Buffer.from("RIFF", "ascii"),
  Buffer.from([0x24, 0x00, 0x00, 0x00]),
  Buffer.from("WEBP", "ascii"),
  Buffer.from("VP8 ", "ascii"),
]);

describe("cloudinary server helpers", () => {
  it("accepts valid JPEG, PNG, and WebP magic bytes", () => {
    expect(hasValidImageMagicBytes(JPEG_HEADER)).toBe(true);
    expect(hasValidImageMagicBytes(PNG_HEADER)).toBe(true);
    expect(hasValidImageMagicBytes(WEBP_HEADER)).toBe(true);
  });

  it("rejects non-image payloads even if MIME type is spoofed", () => {
    const fakeBuffer = Buffer.from("<script>alert(1)</script>", "utf8");
    expect(hasValidImageMagicBytes(fakeBuffer)).toBe(false);
    expect(
      validateProfilePhoto({
        mimeType: "image/jpeg",
        size: fakeBuffer.length,
        buffer: fakeBuffer,
      })
    ).toMatch(/valid JPG, PNG, or WebP/i);
  });

  it("rejects unsupported MIME types and oversized files", () => {
    expect(
      validateProfilePhoto({
        mimeType: "image/svg+xml",
        size: 120,
        buffer: JPEG_HEADER,
      })
    ).toMatch(/JPG, PNG, or WebP/i);

    expect(
      validateProfilePhoto({
        mimeType: "image/webp",
        size: MAX_PROFILE_PHOTO_BYTES + 1,
        buffer: WEBP_HEADER,
      })
    ).toMatch(/5 MB/i);
  });

  it("accepts a valid WebP profile photo under the size limit", () => {
    expect(
      validateProfilePhoto({
        mimeType: "image/webp",
        size: WEBP_HEADER.length,
        buffer: WEBP_HEADER,
      })
    ).toBeNull();
  });

  it("produces deterministic sorted SHA-1 Cloudinary signatures", () => {
    const sig1 = signCloudinaryParams(
      { timestamp: 1700000000, folder: "crewor/avatars", format: "webp" },
      "test-secret"
    );
    const sig2 = signCloudinaryParams(
      { format: "webp", timestamp: 1700000000, folder: "crewor/avatars" },
      "test-secret"
    );
    expect(sig1).toBe(sig2);
    expect(sig1).toMatch(/^[0-9a-f]{40}$/);
  });
});
