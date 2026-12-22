"use client";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import Image from "next/image";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { IMAGE_LIMIT_MB, IMAGE_TYPES, imageProblem, type PublicBucket, publicImage } from "@/lib/images";
import { createClient } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";

const EXTENSION: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

/**
 * Uploads straight to Storage as the signed-in user. Storage policies decide
 * whether this person may write to this store's folder.
 */
export function ImageUpload({ bucket, storeId, value, onChange, label, onBusyChange, disabled, className }: {
  bucket: PublicBucket; storeId: string; value: string | null; onChange: (path: string | null) => void;
  label: string; onBusyChange?: (busy: boolean) => void; disabled?: boolean; className?: string;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const src = publicImage(bucket, value);

  async function pick(file: File | undefined) {
    if (!file) return;
    const problem = imageProblem(file, bucket);
    if (problem) return setError(problem);
    setError(null); setBusy(true); onBusyChange?.(true);
    try {
      // Decoding proves the file really is an image, whatever its name says.
      (await createImageBitmap(file)).close();
      const path = `${storeId}/${crypto.randomUUID()}.${EXTENSION[file.type]}`;
      const { error: failed } = await createClient().storage.from(bucket).upload(path, file, { contentType: file.type, cacheControl: "31536000" });
      if (failed) setError("The image couldn't be uploaded. Your account may not have permission right now.");
      else onChange(path);
    } catch {
      setError("That file couldn't be read as an image.");
    } finally {
      setBusy(false); onBusyChange?.(false);
    }
  }

  return (
    <div className={cn("grid gap-2", className)}>
      <span className="text-sm font-semibold" id={`${id}-label`}>{label}</span>
      <div className="flex items-center gap-4">
        <label className={cn("relative grid size-28 shrink-0 place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-line bg-cream text-muted transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-forest-soft", disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:border-forest/40")}>
          <input type="file" accept={IMAGE_TYPES.join(",")} disabled={disabled || busy} aria-labelledby={`${id}-label`} aria-describedby={`${id}-note`} className="absolute inset-0 cursor-pointer opacity-0"
            onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
          {src && <Image src={src} alt="" fill sizes="112px" className="pointer-events-none object-cover" />}
          {busy ? <Loader2 className="z-10 size-7 animate-spin rounded-full bg-white p-1 text-forest" aria-label="Uploading" /> : !src && <ImagePlus className="size-6" aria-hidden />}
        </label>
        <div className="grid justify-items-start gap-2 text-sm">
          <p id={`${id}-note`} className="text-muted">{src ? "Click the image to replace it." : "Click to choose an image."}<br />PNG, JPEG or WebP, up to {IMAGE_LIMIT_MB[bucket]} MB.</p>
          {src && !busy && !disabled && <Button variant="dangerGhost" size="sm" onClick={() => onChange(null)}><Trash2 />Remove image</Button>}
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
