import { discountLabel, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

/** The shelf-edge tag: offer price on acid, original struck through beside it. */
export function PriceTag({ original, offer, size = "md", className }: { original: number; offer: number; size?: "md" | "lg"; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <span className={cn("price-tag inline-flex items-center rounded-r-md bg-lime pr-2.5 font-display font-semibold text-ink tabular-nums", size === "lg" ? "h-13 text-3xl" : "h-8 text-lg")}>
        <span className="sr-only">Offer price </span>{formatPrice(offer)}
      </span>
      {original > offer && (
        <span className={cn("text-muted tabular-nums", size === "lg" ? "text-lg" : "text-sm")}>
          <span className="sr-only">Original price </span><s>{formatPrice(original)}</s>
        </span>
      )}
    </span>
  );
}

export function DiscountBadge({ percent, className }: { percent: number; className?: string }) {
  const label = discountLabel(percent);
  return label && <span className={cn("rounded-lg bg-flame px-2 py-1 text-xs font-bold text-ink", className)}>{label}</span>;
}
