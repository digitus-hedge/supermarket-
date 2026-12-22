import { MapPin, Store } from "lucide-react";
import Link from "next/link";
import { ProductImage } from "@/components/shared/images";
import { DiscountBadge, PriceTag } from "@/components/shared/price";
import { OFFER_TYPE_LABEL, type OfferType } from "@/lib/constants";
import { timeLeft } from "@/lib/format";
import { cn } from "@/lib/utils";

export type OfferCardData = {
  id: string; product_name: string; image_path: string | null; product_category: string;
  original_price: number; offer_price: number; discount_percent: number; offer_type: OfferType;
  badge: string | null; expires_at: string; store_name: string; area: string;
};

/** `preview` renders the same card without a link, for the offer form. */
export function OfferCard({ offer, preview, priority }: { offer: OfferCardData; preview?: boolean; priority?: boolean }) {
  const left = timeLeft(offer.expires_at);
  const body = (
    <>
      <div className="relative aspect-square overflow-hidden bg-cream-deep">
        <ProductImage path={offer.image_path} category={offer.product_category} alt={offer.product_name} priority={priority}
          sizes="(min-width: 1280px) 280px, (min-width: 768px) 30vw, 48vw" className="transition-transform duration-500 group-hover:scale-[1.04]" />
        <DiscountBadge percent={offer.discount_percent} className="absolute top-2.5 left-2.5" />
        {offer.badge && <span className="absolute right-2.5 bottom-2.5 max-w-[80%] truncate rounded-lg bg-white/95 px-2 py-1 text-xs font-bold text-forest shadow-card">{offer.badge}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-3 sm:p-4">
        <h3 className="line-clamp-2 min-h-[2.6em] text-sm leading-snug font-semibold tracking-normal sm:text-base">{offer.product_name}</h3>
        <PriceTag original={offer.original_price} offer={offer.offer_price} className="flex-wrap gap-y-1" />
        <div className="mt-auto grid grid-cols-[minmax(0,1fr)] gap-1 border-t border-line pt-2.5 text-xs text-muted">
          <span className="flex items-center gap-1.5"><Store className="size-3.5 shrink-0" aria-hidden /><span className="truncate">{offer.store_name}</span></span>
          <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1"><MapPin className="size-3.5 shrink-0" aria-hidden /><span className="max-w-[calc(100%-1.5rem)] truncate">{offer.area}</span><span className={cn("w-full font-semibold sm:ml-auto sm:w-auto", left.startsWith("Ends") ? "text-danger" : "text-forest")}>{left}</span></span>
        </div>
        <span className="sr-only">{OFFER_TYPE_LABEL[offer.offer_type]}</span>
      </div>
    </>
  );
  const classes = "group flex flex-col overflow-hidden rounded-2xl border-2 border-forest/12 bg-white shadow-card transition-[box-shadow,translate,border-color]";
  return preview
    ? <div className={classes}>{body}</div>
    : <Link href={`/offers/${offer.id}`} className={cn(classes, "hover:-translate-y-1 hover:border-forest hover:shadow-hard")}>{body}</Link>;
}
