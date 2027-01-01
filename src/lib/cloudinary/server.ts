import { createHash } from "crypto";

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const MAX_PROFILE_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
}

interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  folder: string;
}

export function getCloudinaryConfig(): CloudinaryConfig | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const folder = process.env.CLOUDINARY_UPLOAD_FOLDER?.trim() || "crewor/avatars";

  if (!cloudName || !apiKey || !apiSecret) {
    return null;
  }

  return { cloudName, apiKey, apiSecret, folder };
}

/**
 * Verify actual file signature bytes so disguised files cannot pass as images.
 */
export function hasValidImageMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 12) return false;

  // JPEG: FF D8 FF
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;
  // WebP: "RIFF" .... "WEBP"
  const isWebp =
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP";

  return isJpeg || isPng || isWebp;
}

export function validateProfilePhoto(input: {
  mimeType: string;
  size: number;
  buffer: Buffer;
}): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(input.mimeType.toLowerCase())) {
    return "Upload a JPG, PNG, or WebP photo.";
  }
  if (input.size <= 0) {
    return "Selected file is empty.";
  }
  if (input.size > MAX_PROFILE_PHOTO_BYTES) {
    return "Photo must be 5 MB or smaller.";
  }
  if (!hasValidImageMagicBytes(input.buffer)) {
    return "File does not look like a valid JPG, PNG, or WebP image.";
  }
  return null;
}

export function signCloudinaryParams(
  params: Record<string, string | number>,
  apiSecret: string
): string {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  return createHash("sha1").update(`${payload}${apiSecret}`).digest("hex");
}

/**
 * Signed server-side upload to Cloudinary with forced .webp optimization.
 */
export async function uploadImageToCloudinary(options: {
  buffer: Buffer;
  mimeType: string;
  folder: string;
  publicIdPrefix: string;
  transformation: string;
}): Promise<CloudinaryUploadResult> {
  const config = getCloudinaryConfig();
  if (!config) {
    throw new Error("CLOUDINARY_NOT_CONFIGURED");
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const safePrefix = options.publicIdPrefix.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || "img";
  const publicId = `${safePrefix}-${timestamp}`;

  const paramsToSign: Record<string, string | number> = {
    folder: options.folder,
    format: "webp",
    public_id: publicId,
    timestamp,
    transformation: options.transformation,
  };

  const signature = signCloudinaryParams(paramsToSign, config.apiSecret);

  const form = new FormData();
  const base64 = options.buffer.toString("base64");
  form.append("file", `data:${options.mimeType};base64,${base64}`);
  form.append("api_key", config.apiKey);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);
  form.append("folder", options.folder);
  form.append("public_id", publicId);
  form.append("format", "webp");
  form.append("transformation", options.transformation);

  const endpoint = `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`;
  const res = await fetch(endpoint, {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    throw new Error("CLOUDINARY_UPLOAD_FAILED");
  }

  const data = (await res.json()) as {
    secure_url?: string;
    public_id?: string;
    width?: number;
    height?: number;
    format?: string;
  };

  if (!data.secure_url || !data.public_id) {
    throw new Error("CLOUDINARY_INVALID_RESPONSE");
  }

  return {
    secureUrl: data.secure_url,
    publicId: data.public_id,
    width: data.width ?? 800,
    height: data.height ?? 900,
    format: data.format ?? "webp",
  };
}

/**
 * Signed server-side upload to Cloudinary that automatically crops around the face
 * and converts the stored asset to optimized .webp format.
 */
export async function uploadProfilePhotoToCloudinary(
  buffer: Buffer,
  mimeType: string,
  userId: string
): Promise<CloudinaryUploadResult> {
  const config = getCloudinaryConfig();
  if (!config) {
    throw new Error("CLOUDINARY_NOT_CONFIGURED");
  }
  const shortUserId = userId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 12) || "user";
  return uploadImageToCloudinary({
    buffer,
    mimeType,
    folder: config.folder,
    publicIdPrefix: `worker-${shortUserId}`,
    transformation: "c_fill,g_face,w_800,h_900,q_auto:good,f_webp",
  });
}

/**
 * Best-effort cleanup of replaced/deleted avatars in Cloudinary.
 */
export async function deleteCloudinaryImage(publicId: string | null | undefined): Promise<void> {
  if (!publicId) return;
  const config = getCloudinaryConfig();
  if (!config) return;

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams(
    { public_id: publicId, timestamp },
    config.apiSecret
  );

  const form = new FormData();
  form.append("public_id", publicId);
  form.append("api_key", config.apiKey);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);

  try {
    await fetch(`https://api.cloudinary.com/v1_1/${config.cloudName}/image/destroy`, {
      method: "POST",
      body: form,
    });
  } catch {
    // Best-effort cleanup; never break user flow on orphan delete errors.
  }
}
