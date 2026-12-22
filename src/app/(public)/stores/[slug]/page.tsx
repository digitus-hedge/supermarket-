import { Mail, MapPin, Phone, Tag } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TYPE_TITLE } from "@/components/public/chrome";
import { OfferGrid } from "@/components/public/grids";
import { StoreLogo } from "@/components/shared/images";
import { EmptyState } from "@/components/ui/misc";
import { OFFER_TYPES, STORE_TYPE_LABEL } from "@/lib/constants";
import { getOffers, getStore } from "@/lib/queries/public";

export async function generateMetadata({ params }: PageProps<"/stores/[slug]">): Promise<Metadata> {
  const store = await getStore((await params).slug);
  if (!store) return { title: "Store not found" };
  return { title: `${store.name}, ${store.area}`, description: store.description ?? `Live offers from ${store.name} in ${store.area}.` };
}

export default async function StorePage({ params }: PageProps<"/stores/[slug]">) {
  const store = await getStore((await params).slug);
  if (!store) notFound();
  const { offers } = await getOffers({ store: store.id, limit: 200 });
  const contact = "flex min-h-8 items-center gap-2.5 text-white/85";
  return (
    <>
      <section className="bg-forest text-white">
        <div className="mx-auto grid grid-cols-1 max-w-7xl gap-8 px-4 py-10 sm:px-8 sm:py-14 md:grid-cols-[1fr_auto] md:items-end">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <StoreLogo path={store.logo_path} name={store.name} className="size-24 rounded-3xl bg-white text-3xl text-forest ring-2 ring-white/15" />
            <div><p className="font-semibold text-lime">{STORE_TYPE_LABEL[store.store_type]} in {store.area}</p><h1 className="mt-1 font-display text-4xl leading-[0.96] font-semibold sm:text-6xl">{store.name}</h1>{store.description && <p className="mt-3 max-w-xl leading-relaxed text-white/80">{store.description}</p>}</div>
          </div>
          <address className="grid max-w-xs gap-1 text-sm not-italic">
            <p className={contact}><MapPin className="size-4 shrink-0 text-lime" aria-hidden />{store.address ?? `${store.area}, ${store.district}, ${store.state}`}</p>
            {store.contact_phone && <a href={`tel:${store.contact_phone.replace(/[^+\d]/g, "")}`} className={`${contact} hover:text-white hover:underline`}><Phone className="size-4 shrink-0 text-lime" aria-hidden />{store.contact_phone}</a>}
            {store.contact_email && <a href={`mailto:${store.contact_email}`} className={`${contact} hover:text-white hover:underline`}><Mail className="size-4 shrink-0 text-lime" aria-hidden />{store.contact_email}</a>}
          </address>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        {offers.length === 0 && <EmptyState icon={Tag} title="No live offers right now">Check back soon. New offers appear here as soon as {store.name} publishes them.</EmptyState>}
        {OFFER_TYPES.map((type) => {
          const list = offers.filter((o) => o.offer_type === type);
          return list.length > 0 && <section key={type} className="pt-12"><h2 className="mb-5 font-display text-3xl font-semibold">{TYPE_TITLE[type]}</h2><OfferGrid offers={list} /></section>;
        })}
      </div>
    </>
  );
}
