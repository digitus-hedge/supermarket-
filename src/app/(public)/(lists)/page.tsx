import { ArrowRight, Search, Tag } from "lucide-react";
import Link from "next/link";
import { TYPE_TITLE } from "@/components/public/chrome";
import { OfferGrid, StoreGrid } from "@/components/public/grids";
import { WidenButton } from "@/components/public/location-picker";
import { Marquee } from "@/components/shared/marquee";
import { Reveal } from "@/components/shared/reveal";
import { CATEGORY_ICON } from "@/components/shared/category-icon";
import { ProductImage } from "@/components/shared/images";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { OFFER_TYPES, type OfferType, PRODUCT_CATEGORIES, PRODUCT_CATEGORY_LABEL } from "@/lib/constants";
import { formatPrice } from "@/lib/format";
import { resolveScope, widen } from "@/lib/location";
import { getOffers, getScope, getStores } from "@/lib/queries/public";

const TYPE_ABOUT: Record<OfferType, string> = {
  DAILY: "Gone by tomorrow, so shop today", WEEKLY: "Stock up for the days ahead", SPECIAL_DAY: "For festivals, gifting and get-togethers",
};

const TICKER = ["Daily deals", "Weekly offers", "Special day offers", "Prices from the shelf", "Near you"];

function Section({ title, about, href, linkLabel, children, eyebrow }: {
  title: string; about?: string; href?: string; linkLabel?: string; eyebrow?: string; children: React.ReactNode;
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-8 sm:pt-16">
      <Reveal>
        <div className="mb-5 flex items-end justify-between gap-4 sm:mb-6">
          <div>
            {eyebrow && <p className="label mb-2 text-flame">{eyebrow}</p>}
            <h2 className="font-display text-3xl leading-[0.98] font-semibold sm:text-4xl">{title}</h2>
            {about && <p className="mt-1.5 text-muted">{about}</p>}
          </div>
          {href && (
            <Link href={href} className="group flex shrink-0 items-center gap-1.5 py-1 text-sm font-bold underline-offset-4 hover:underline">
              {linkLabel}<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          )}
        </div>
      </Reveal>
      {children}
    </section>
  );
}

export default async function HomePage() {
  const { scope, tree } = await getScope();
  const wider = widen(scope);
  const nearby = resolveScope(tree, wider.value)!;
  const [featured, stores, ...byType] = await Promise.all([
    getOffers({ scope, sort: "discount", limit: 4 }),
    getStores({ scope: nearby, limit: 6 }),
    ...OFFER_TYPES.map((type) => getOffers({ scope, type, sort: "ending", limit: 4 })),
  ]);
  // The hero always shows real live offers, borrowing from nearby if needed.
  const hero = featured.offers.length >= 3 ? featured.offers.slice(0, 3) : (await getOffers({ sort: "discount", limit: 3 })).offers;

  return (
    <>
      <section className="relative overflow-hidden bg-forest text-white">
        <div className="mx-auto grid grid-cols-1 max-w-7xl items-center gap-10 px-4 py-12 sm:px-8 lg:grid-cols-[1.08fr_1fr] lg:py-16">
          <div>
            <p className="price-tag inline-flex h-9 items-center rounded-r-md bg-flame pr-4 label text-ink sm:text-[0.78rem]">
              Live in {scope.level === "all" ? "every area" : scope.name}
            </p>
            <h1 className="mt-5 font-display text-[2.9rem] leading-[0.92] font-semibold sm:text-6xl lg:text-[4.5rem]">
              Today&apos;s best prices,<br className="hidden sm:block" /> <span className="text-lime">down the road.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/80">
              See what supermarkets in {scope.level === "all" ? "your area" : scope.name} have on offer right now, before you leave home.
            </p>
            <form action="/offers" role="search" className="mt-8 flex max-w-xl gap-2 rounded-full bg-cream p-2 focus-within:outline-3 focus-within:outline-lime">
              <label className="relative min-w-0 flex-1">
                <span className="sr-only">Search for a product</span>
                <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted" aria-hidden />
                <input type="search" name="q" placeholder="Try mango, rice or coffee" className="h-12 w-full bg-transparent pr-2 pl-10 text-base text-ink outline-none placeholder:text-muted" />
              </label>
              <Button type="submit" variant="accent" className="h-12 px-5 sm:px-7">Search</Button>
            </form>
            <p className="mt-4 text-sm text-white/70">
              {featured.total > 0 ? `${featured.total} live ${featured.total === 1 ? "offer" : "offers"} in ${scope.name === "All areas" ? "all areas" : scope.name}. No account needed.` : "No account needed."}
            </p>
          </div>

          {hero.length > 0 && (
            <ul aria-label="Top savings" className="relative mx-auto grid w-full max-w-md grid-cols-2 gap-3 sm:gap-4 lg:max-w-none">
              {hero.map((o, i) => (
                <li key={o.id} className={i === 0 ? "row-span-2" : ""}>
                  <Link
                    href={`/offers/${o.id}`}
                    className={`group relative block overflow-hidden rounded-3xl bg-cream-deep ring-1 ring-white/15 transition-all duration-300 hover:-translate-y-1 hover:rotate-1 hover:shadow-[6px_6px_0_var(--color-lime)] ${i === 0 ? "h-full min-h-72" : "aspect-[4/3]"}`}
                  >
                    <ProductImage path={o.image_path} category={o.product_category} alt={o.product_name} priority sizes="(min-width: 1024px) 300px, 50vw" className="transition-transform duration-500 group-hover:scale-105" />
                    <span className="price-tag absolute right-0 bottom-4 flex h-11 items-center bg-lime pr-4 font-display text-xl font-semibold text-ink tabular-nums sm:text-2xl">{formatPrice(o.offer_price)}</span>
                    {o.discount_percent >= 1 && <span className="absolute top-3 left-3 rounded-lg bg-flame px-2.5 py-1 text-sm font-bold text-ink">{Math.floor(o.discount_percent)}% off</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Category ticker: a running band, made useful. */}
      <div className="border-b-2 border-forest bg-flame py-3 text-ink">
        <Marquee label="Offer categories" speed="normal" gap="2.5rem">
          {TICKER.map((line) => (
            <span key={line} className="label flex items-center gap-4 whitespace-nowrap">
              {line}
              <svg viewBox="0 0 24 24" className="size-3.5 shrink-0" aria-hidden><path d="M3 12 11 3h9v9l-9 9Z" fill="currentColor" /></svg>
            </span>
          ))}
        </Marquee>
      </div>

      <nav aria-label="Popular categories" className="border-b border-line bg-cream-deep">
        <ul className="no-scrollbar mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-4 sm:px-8 lg:justify-between">
          {PRODUCT_CATEGORIES.filter((c) => c !== "other").map((c) => {
            const Icon = CATEGORY_ICON[c];
            return (
              <li key={c}>
                <Link href={`/offers?category=${c}`} className="flex h-11 items-center gap-2 rounded-full border-2 border-forest/15 bg-cream px-4 text-sm font-semibold whitespace-nowrap transition-colors hover:border-forest hover:bg-lime">
                  <Icon className="size-4" aria-hidden />{PRODUCT_CATEGORY_LABEL[c]}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {featured.total === 0 ? (
        <EmptyState icon={Tag} title={`No live offers in ${scope.name} yet`} className="pt-20" action={scope.level !== "all" && <WidenButton {...wider} />}>
          Stores nearby may have something for you.
        </EmptyState>
      ) : (
        <>
          <Section eyebrow="Start here" title="Biggest savings" about={scope.level === "all" ? "Across every store" : `Around ${scope.name}`} href="/offers" linkLabel="All offers">
            <Reveal><OfferGrid offers={featured.offers} /></Reveal>
          </Section>
          {OFFER_TYPES.map((type, i) => byType[i]!.offers.length > 0 && (
            <Section key={type} eyebrow="This week" title={TYPE_TITLE[type]} about={TYPE_ABOUT[type]} href={`/offers?type=${type}`} linkLabel="See all">
              <Reveal><OfferGrid offers={byType[i]!.offers} /></Reveal>
            </Section>
          ))}
        </>
      )}
      {stores.length > 0 && (
        <Section eyebrow="Nearby" title={nearby.level === "all" ? "Participating stores" : `Stores in ${nearby.name}`} href="/stores" linkLabel="All stores">
          <Reveal><StoreGrid stores={stores} /></Reveal>
        </Section>
      )}
    </>
  );
}
