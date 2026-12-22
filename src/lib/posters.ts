import type { OfferType, PosterFormat, PosterTemplate } from "@/lib/constants";

/** Design size in CSS pixels: A4 at 150 dpi. Exported at 2x, which is A4 at 300 dpi. */
export const POSTER_WIDTH = 1240;
export const POSTER_HEIGHT = 1754;
export const EXPORT_SCALE = 2;

export const TEMPLATES: Record<PosterTemplate, { name: string; about: string; max: number; swatch: [string, string, string] }> = {
  DAILY_FRESH: { name: "Daily Fresh", about: "Calm and premium. Best for 1 to 4 fresh picks.", max: 4, swatch: ["#F8F6EF", "#153C32", "#C5E86C"] },
  WEEKLY_BLAST: { name: "Weekly Blast", about: "Loud and bold. Fits up to 9 products.", max: 9, swatch: ["#FFE029", "#111111", "#E8261C"] },
  FESTIVAL_SPECIAL: { name: "Festival Special", about: "Warm and festive. Fits up to 6 products.", max: 6, swatch: ["#7A1022", "#F0B849", "#FFF3DC"] },
};
export const TEMPLATE_KEYS = Object.keys(TEMPLATES) as PosterTemplate[];

export const DEFAULTS: Record<OfferType, { template: PosterTemplate; headline: string; message: string }> = {
  DAILY: { template: "DAILY_FRESH", headline: "Fresh today, priced right.", message: "Picked this morning. Here until stocks last." },
  WEEKLY: { template: "WEEKLY_BLAST", headline: "Big week, small prices", message: "Stock up and save all week long." },
  SPECIAL_DAY: { template: "FESTIVAL_SPECIAL", headline: "Celebrate with more", message: "Festive favourites at prices worth sharing." },
};

export const FORMATS: Record<PosterFormat, { label: string; about: string; extension: string; mime: string }> = {
  png: { label: "PNG", about: "Sharpest image", extension: "png", mime: "image/png" },
  jpeg: { label: "JPEG", about: "Smaller, for WhatsApp", extension: "jpg", mime: "image/jpeg" },
  pdf: { label: "PDF", about: "A4, ready to print", extension: "pdf", mime: "application/pdf" },
};

/** Columns for a product count, and how far the first card stretches to leave no gaps. */
export function gridFor(count: number, maxColumns: number) {
  const columns = Math.min(count <= 2 ? 1 : count <= 6 ? 2 : 3, maxColumns);
  const remainder = count % columns;
  return { columns, firstSpan: remainder === 0 ? 1 : columns - remainder + 1 };
}
