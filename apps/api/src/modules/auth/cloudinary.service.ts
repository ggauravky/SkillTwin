import crypto from "node:crypto";
import { config } from "../../config.js";

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
}

export class CloudinaryConfigError extends Error {
  public readonly code = "CLOUDINARY_NOT_CONFIGURED";
  public readonly status = 503;

  constructor() {
    super(
      "Cloudinary is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to apps/api/.env."
    );
    this.name = "CloudinaryConfigError";
  }
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    config.CLOUDINARY_CLOUD_NAME.trim() &&
      config.CLOUDINARY_API_KEY.trim() &&
      config.CLOUDINARY_API_SECRET.trim()
  );
}

/**
 * Signs and uploads a user avatar buffer directly to Cloudinary's REST upload API.
 * Uses Node built-in crypto + fetch (no extra SDK dependency).
 */
export async function uploadAvatarToCloudinary(
  buffer: Buffer,
  mimeType: string,
  userId: string
): Promise<CloudinaryUploadResult> {
  if (!isCloudinaryConfigured()) {
    throw new CloudinaryConfigError();
  }

  const cloudName = config.CLOUDINARY_CLOUD_NAME.trim();
  const apiKey = config.CLOUDINARY_API_KEY.trim();
  const apiSecret = config.CLOUDINARY_API_SECRET.trim();
  const folder = (config.CLOUDINARY_FOLDER || "skilltwin/avatars").trim().replace(/^\/+|\/+$/g, "");
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const safeUserId = userId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64);
  const publicId = `avatar_${safeUserId}`;

  // Cloudinary SHA-1 signature requires parameters sorted alphabetically
  const paramsToSign = `folder=${folder}&overwrite=true&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

  const ext = mimeType.split("/")[1]?.replace("jpeg", "jpg") || "png";
  const formData = new FormData();
  const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
  formData.append("file", blob, `${publicId}.${ext}`);
  formData.append("api_key", apiKey);
  formData.append("timestamp", timestamp);
  formData.append("folder", folder);
  formData.append("public_id", publicId);
  formData.append("overwrite", "true");
  formData.append("signature", signature);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
    method: "POST",
    body: formData,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };

  if (!response.ok || !payload.secure_url) {
    throw new Error(payload.error?.message || "Cloudinary image upload failed.");
  }

  return {
    secureUrl: payload.secure_url,
    publicId: payload.public_id || `${folder}/${publicId}`,
  };
}
