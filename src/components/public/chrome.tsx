import Link from "next/link";
import { Suspense } from "react";
import { LocationPicker, LocationPrompt } from "@/components/public/location-picker";
import { NavLinks } from "@/components/public/nav-links";
import { Logo } from "@/components/shared/logo";
import { Skeleton } from "@/components/ui/misc";
import { OFFER_TYPES } from "@/lib/constants";
import { getScope } from "@/lib/queries/public";

export async function PublicHeader() {
  const { scope, tree, chosen } = await getScope();
  return (
    <>
      <a href="#main" className="sr-only z-50 rounded-lg bg-white px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
      {!chosen && <Suspense><LocationPrompt areaName={scope.name} /></Suspense>}
      <header className="sticky top-0 z-30 border-b border-line bg-cream/92 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 px-4 sm:h-18 sm:flex-nowrap sm:px-8">
          <Link href="/" className="flex h-15 items-center" aria-label="KadaPulse home"><Logo /></Link>
          <div className="order-last flex w-full items-center gap-1 pb-2 sm:order-none sm:w-auto sm:pb-0"><NavLinks /></div>
          <div className="ml-auto flex min-w-0 items-center gap-2">
            <Suspense fallback={<Skeleton className="h-11 w-36" />}><LocationPicker tree={tree} scope={scope} className="max-w-40 sm:max-w-56" /></Suspense>
            <Link href="/login" className="hidden h-11 items-center rounded-xl px-3.5 text-sm font-semibold hover:bg-forest/8 md:inline-flex">Store sign in</Link>
          </div>
        </div>
      </header>
    </>
  );
}

export function PublicFooter() {
  const links = "grid gap-2.5 text-sm text-white/75 [&_a]:w-fit [&_a:hover]:text-white [&_a:hover]:underline [&_a]:underline-offset-4";
  return (
    <footer className="mt-20 bg-forest text-white">
      <div className="mx-auto grid grid-cols-1 max-w-7xl gap-10 px-4 py-14 sm:grid-cols-[2fr_1fr_1fr] sm:px-8">
        <div><Logo onDark /><p className="mt-4 text-lg font-semibold text-lime">Local deals. Live savings.</p><p className="mt-2 max-w-sm text-sm leading-relaxed text-white/70">Offers are published by the stores themselves and disappear the moment they end. Prices and stock are set by each store.</p></div>
        <nav aria-label="Offers"><h2 className="mb-3 font-bold tracking-normal">Offers</h2><div className={links}>{OFFER_TYPES.map((t) => <Link key={t} href={`/offers?type=${t}`}>{TYPE_TITLE[t]}</Link>)}<Link href="/offers">All offers</Link></div></nav>
        <nav aria-label="Stores"><h2 className="mb-3 font-bold tracking-normal">Stores</h2><div className={links}><Link href="/stores">Find a store</Link><Link href="/login">Store sign in</Link></div></nav>
      </div>
      <p className="border-t border-white/12 px-4 py-5 text-center text-xs text-white/60">KadaPulse. Regional supermarket offers.</p>
    </footer>
  );
}

export const TYPE_TITLE = { DAILY: "Daily deals", WEEKLY: "Weekly offers", SPECIAL_DAY: "Special day offers" } as const;
