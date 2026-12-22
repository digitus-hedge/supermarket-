import { MapPin, Tag } from "lucide-react";
import Link from "next/link";
import { OfferCard } from "@/components/offers/offer-card";
import { StoreLogo } from "@/components/shared/images";
import { Skeleton } from "@/components/ui/misc";
import { STORE_TYPE_LABEL } from "@/lib/constants";
import type { PublicOffer, PublicStore } from "@/lib/queries/public";

const offerGrid = "grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4";

export function OfferGrid({ offers, priority = 0 }: { offers: PublicOffer[]; priority?: number }) {
  return <ul className={offerGrid}>{offers.map((o, i) => <li key={o.id} className="grid">{<OfferCard offer={o} priority={i < priority} />}</li>)}</ul>;
}

export function OfferGridSkeleton({ count = 8 }: { count?: number }) {
  return <div role="status" aria-label="Loading offers" className={offerGrid}>{Array.from({ length: count }, (_, i) => <Skeleton key={i} className="aspect-[3/4.6] rounded-2xl" />)}</div>;
}

export function StoreGrid({ stores }: { stores: PublicStore[] }) {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {stores.map((s) => (
        <li key={s.id} className="grid">
          <Link href={`/stores/${s.slug}`} className="flex gap-4 rounded-2xl border-2 border-forest/12 bg-white p-4 shadow-card transition-[box-shadow,translate,border-color] hover:-translate-y-1 hover:border-forest hover:shadow-hard sm:p-5">
            <StoreLogo path={s.logo_path} name={s.name} className="size-16 rounded-2xl text-xl" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{s.name}</span>
              <span className="mt-0.5 flex items-center gap-1.5 text-sm text-muted"><MapPin className="size-3.5 shrink-0" aria-hidden /><span className="truncate">{s.area}, {s.district}</span></span>
              <span className="mt-2.5 flex flex-wrap gap-2 text-xs font-semibold"><span className="flex items-center gap-1 rounded-full bg-lime px-2.5 py-1 text-ink"><Tag className="size-3" aria-hidden />{s.live_offers} live {s.live_offers === 1 ? "offer" : "offers"}</span><span className="rounded-full bg-cream-deep px-2.5 py-1">{STORE_TYPE_LABEL[s.store_type]}</span></span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
