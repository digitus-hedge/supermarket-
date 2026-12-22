import { ArrowLeft, CalendarDays, MapPin, Tag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OfferGrid } from "@/components/public/grids";
import { ProductImage, StoreLogo } from "@/components/shared/images";
import { PriceTag } from "@/components/shared/price";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { OFFER_TYPE_LABEL, PRODUCT_CATEGORY_LABEL } from "@/lib/constants";
import { discountLabel, formatPrice, formatValidity, timeLeft } from "@/lib/format";
import { publicImage } from "@/lib/images";
import { getOffer, getOffers } from "@/lib/queries/public";
import { uuidOf } from "@/lib/search-params";

async function load(params: PageProps<"/offers/[id]">["params"]) {
  const id = uuidOf((await params).id);
  return id ? getOffer(id) : null;
}

export async function generateMetadata({ params }: PageProps<"/offers/[id]">): Promise<Metadata> {
  const o = await load(params);
  if (!o) return { title: "Offer ended" };
  const image = publicImage("product-images", o.image_path);
  return {
    title: `${o.product_name} for ${formatPrice(o.offer_price)}`,
    description: `${formatPrice(o.offer_price)} instead of ${formatPrice(o.original_price)} at ${o.store_name}, ${o.area}. ${formatValidity(o.starts_at, o.expires_at)}.`,
    openGraph: image ? { images: [image] } : undefined,
  };
}

export default async function OfferPage({ params }: PageProps<"/offers/[id]">) {
  const o = await load(params);
  if (!o) notFound();
  const more = await getOffers({ store: o.store_id, excludeId: o.id, limit: 4 });
  const saving = Math.round((o.original_price - o.offer_price) * 100) / 100;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
      <Link href="/offers" className="mb-4 inline-flex items-center gap-1.5 py-2 text-sm font-semibold text-forest hover:underline"><ArrowLeft className="size-4" aria-hidden />All offers</Link>
      <article className="grid grid-cols-1 gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        <div className="relative aspect-square overflow-hidden rounded-3xl bg-cream-deep shadow-card lg:max-h-[620px]"><ProductImage path={o.image_path} category={o.product_category} alt={o.product_name} priority sizes="(min-width: 1024px) 620px, 100vw" /></div>
        <div className="flex flex-col items-start lg:py-4">
          <div className="flex flex-wrap gap-2"><Badge tone="green">{OFFER_TYPE_LABEL[o.offer_type]}</Badge><Badge>{PRODUCT_CATEGORY_LABEL[o.product_category]}</Badge>{o.badge && <Badge tone="amber">{o.badge}</Badge>}</div>
          <h1 className="mt-4 font-display text-4xl leading-[0.94] font-semibold sm:text-6xl">{o.product_name}</h1>
          <PriceTag size="lg" original={o.original_price} offer={o.offer_price} className="mt-6" />
          {saving > 0 && <p className="mt-3 font-semibold text-forest">You save {formatPrice(saving)}{discountLabel(o.discount_percent) && ` (${discountLabel(o.discount_percent)})`}</p>}
          {o.description && <p className="mt-6 max-w-prose text-lg leading-relaxed text-ink/85">{o.description}</p>}
          <p className="mt-6 flex items-center gap-2.5"><CalendarDays className="size-5 text-forest" aria-hidden /><span>{formatValidity(o.starts_at, o.expires_at)}. <strong>{timeLeft(o.expires_at)}.</strong></span></p>
          <div className="mt-8 flex w-full flex-wrap items-center gap-4 rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5">
            <StoreLogo path={o.store_logo_path} name={o.store_name} className="size-14 rounded-2xl" />
            <div className="min-w-36 flex-1"><p className="font-bold">{o.store_name}</p><p className="flex items-center gap-1.5 text-sm text-muted"><MapPin className="size-3.5" aria-hidden />{o.area}, {o.district}</p></div>
            <Button asChild><Link href={`/stores/${o.store_slug}`}><Tag />Visit store page</Link></Button>
          </div>
        </div>
      </article>
      {more.offers.length > 0 && <section className="mt-16"><h2 className="mb-5 font-display text-3xl font-semibold">More from {o.store_name}</h2><OfferGrid offers={more.offers} /></section>}
    </div>
  );
}
