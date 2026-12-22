"use client";
import { Package } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import type { ProductCategory } from "@/lib/constants";
import { publicImage } from "@/lib/images";
import { cn, initials } from "@/lib/utils";
import { CATEGORY_ICON } from "./category-icon";

/** Fills its (relative, sized) parent. Falls back to a category icon. */
export function ProductImage({ path, category, alt, sizes, priority, className }: {
  path: string | null; category: string; alt: string; sizes: string; priority?: boolean; className?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const src = publicImage("product-images", path);
  if (!src || failed === src) {
    const Icon = CATEGORY_ICON[category as ProductCategory] ?? Package;
    return <span role="img" aria-label={alt} className="absolute inset-0 grid place-items-center bg-cream-deep text-forest/35"><Icon className="size-1/3 max-h-16" aria-hidden /></span>;
  }
  return <Image src={src} alt={alt} fill sizes={sizes} preload={priority} onError={() => setFailed(src)} className={cn("object-cover", className)} />;
}

export function StoreLogo({ path, name, className }: { path: string | null; name: string; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const src = publicImage("store-logos", path);
  return (
    <span className={cn("relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-forest text-sm font-bold text-lime", className)}>
      {src && failed !== src
        ? <Image src={src} alt="" fill sizes="96px" onError={() => setFailed(src)} className="object-cover" />
        : <span aria-hidden>{initials(name)}</span>}
    </span>
  );
}
