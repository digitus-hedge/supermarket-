import Link from "next/link";
import { Suspense } from "react";
import { LocationPicker, LocationPrompt } from "@/components/public/location-picker";
import { NavLinks } from "@/components/public/nav-links";
import { Logo } from "@/components/shared/logo";
import { Marquee } from "@/components/shared/marquee";
import { Skeleton } from "@/components/ui/misc";
import { OFFER_TYPES } from "@/lib/constants";
import { getScope } from "@/lib/queries/public";

const TICKER = [
  "Live offers from real stores",
  "Prices set by each supermarket",
  "New deals every morning",
  "No account needed",
  "Print-ready posters for stores",
];

/** Slim band above the header: the storefront's running headline. */
function AnnouncementBar() {
  return (
    <div className="border-b border-forest bg-flame text-ink">
      <Marquee speed="slow" label="About Offerly" className="py-2" gap="2rem">
        {TICKER.map((line) => (
          <span key={line} className="label flex items-center gap-3 whitespace-nowrap">
            {line}
            <svg viewBox="0 0 24 24" className="size-3 shrink-0" aria-hidden><path d="M3 12 11 3h9v9l-9 9Z" fill="currentColor" /></svg>
          </span>
        ))}
      </Marquee>
    </div>
  );
}

export async function PublicHeader() {
  const { scope, tree, chosen } = await getScope();
  return (
    <>
      <a href="#main" className="sr-only z-50 rounded-lg bg-white px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
      {!chosen && <Suspense><LocationPrompt areaName={scope.name} /></Suspense>}
      <div className="hidden sm:block"><AnnouncementBar /></div>
      <header className="sticky top-0 z-30 border-b border-line bg-cream/92 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 px-4 sm:h-18 sm:flex-nowrap sm:px-8">
          <Link href="/" className="flex h-15 items-center" aria-label="Offerly home"><Logo /></Link>
          <div className="order-last flex w-full items-center gap-1 pb-2 sm:order-none sm:w-auto sm:pb-0"><NavLinks /></div>
          <div className="ml-auto flex min-w-0 items-center gap-2">
            <Suspense fallback={<Skeleton className="h-11 w-36" />}><LocationPicker tree={tree} scope={scope} className="max-w-40 sm:max-w-56" /></Suspense>
            <Link href="/login" className="hidden h-11 items-center rounded-full border-2 border-forest px-4 text-sm font-bold hover:bg-forest hover:text-cream md:inline-flex">Store sign in</Link>
          </div>
        </div>
      </header>
    </>
  );
}

export function PublicFooter() {
  const links = "grid gap-2.5 text-sm text-white/75 [&_a]:w-fit [&_a:hover]:text-lime [&_a:hover]:underline [&_a]:underline-offset-4";
  return (
    <footer className="mt-20">
      {/* Closing band: the same display voice as the hero, scrolling away. */}
      <div className="border-y-2 border-forest bg-lime py-4 text-forest sm:py-5">
        <Marquee label="Offerly highlights" speed="normal" gap="2.5rem">
          {["Shop the offers near you", "Fresh every morning", "Save before you leave home", "Offerly"].map((line) => (
            <span key={line} className="flex items-center gap-6 font-display text-[1.7rem] leading-none font-semibold sm:text-[2.5rem]">
              {line}
              <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-flame sm:size-7" aria-hidden><path d="M3 12 11 3h9v9l-9 9Z" fill="currentColor" /></svg>
            </span>
          ))}
        </Marquee>
      </div>

      <div className="bg-forest text-white">
        <div className="mx-auto grid grid-cols-1 max-w-7xl gap-10 px-4 py-14 sm:grid-cols-[2fr_1fr_1fr] sm:px-8">
          <div>
            <Logo onDark />
            <p className="mt-4 font-display text-2xl font-semibold text-lime">Local offers, live now.</p>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/70">Every offer is published by the store itself and disappears the moment it ends. Prices and stock are set by each supermarket.</p>
          </div>
          <nav aria-label="Offers">
            <h2 className="label mb-3 text-flame">Offers</h2>
            <div className={links}>
              {OFFER_TYPES.map((t) => <Link key={t} href={`/offers?type=${t}`}>{TYPE_TITLE[t]}</Link>)}
              <Link href="/offers">All offers</Link>
            </div>
          </nav>
          <nav aria-label="Stores">
            <h2 className="label mb-3 text-lime">Stores</h2>
            <div className={links}>
              <Link href="/stores">Find a store</Link>
              <Link href="/login">Store sign in</Link>
            </div>
          </nav>
        </div>
        <p className="border-t border-white/15 px-4 py-5 text-center label text-white/60">Offerly. Regional supermarket offers.</p>
      </div>
    </footer>
  );
}

export const TYPE_TITLE = { DAILY: "Daily deals", WEEKLY: "Weekly offers", SPECIAL_DAY: "Special day offers" } as const;
