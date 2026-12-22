import { env } from "@/lib/env";

export type PublicBucket = "store-logos" | "product-images";
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const IMAGE_LIMIT_MB: Record<PublicBucket, number> = { "store-logos": 2, "product-images": 5 };

export function publicImage(bucket: PublicBucket, path: string | null | undefined) {
  if (!path) return null;
  return `${env.supabaseUrl}/storage/v1/object/public/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/** Returns a message when the file can't be accepted. Storage enforces the same limits. */
export function imageProblem(file: { type: string; size: number }, bucket: PublicBucket) {
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) return "Choose a PNG, JPEG or WebP image.";
  if (file.size > IMAGE_LIMIT_MB[bucket] * 1024 * 1024) return `Choose an image under ${IMAGE_LIMIT_MB[bucket]} MB.`;
  if (file.size === 0) return "That file is empty.";
  return null;
}
