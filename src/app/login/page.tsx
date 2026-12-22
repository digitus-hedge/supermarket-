import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { UserX } from "lucide-react";
import { signOut } from "@/actions/auth";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/misc";
import { getViewer, homeFor } from "@/lib/auth";
import { safePath } from "@/lib/utils";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error } = await searchParams;
  const viewer = await getViewer();
  const home = homeFor(viewer);
  if (home) redirect(home);

  return (
    <main className="grid grid-cols-1 min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-forest p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Link href="/" className="w-fit"><Logo onDark /></Link>
        <div className="relative z-10 max-w-md">
          <p className="price-tag inline-flex h-9 items-center rounded-r-md bg-lime pr-4 text-sm font-bold text-forest-deep">For store teams</p>
          <p className="mt-6 font-display text-5xl leading-[1.0] font-semibold">Put today&apos;s prices in front of your neighbourhood.</p>
          <p className="mt-5 text-lg leading-relaxed text-white/75">Publish an offer once. It goes live for nearby shoppers and is ready to print as a poster.</p>
        </div>
        <svg viewBox="0 0 600 120" className="absolute inset-x-0 bottom-28 w-full text-lime/15" aria-hidden><path d="M0 70h150l34-58 58 100 38-66 22 24h298" fill="none" stroke="currentColor" strokeWidth="10" strokeLinejoin="round" /></svg>
        <p className="relative text-sm text-white/60">Local deals. Live savings.</p>
      </section>
      <section className="flex flex-col justify-center px-5 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <Link href="/" className="mb-10 inline-block lg:hidden"><Logo /></Link>
          <h1 className="font-display text-4xl leading-[0.98] font-semibold">Sign in</h1>
          <p className="mt-2 text-muted">For supermarket managers and Offerly administrators.</p>
          <div className="mt-8 grid gap-5">
            {viewer ? (
              <>
                <Notice icon={UserX} title="Your account isn't linked to a store yet">You&apos;re signed in as {viewer.email}. Ask your Offerly administrator to assign your store.</Notice>
                <form action={signOut}><Button type="submit" variant="outline" className="w-full">Sign out</Button></form>
              </>
            ) : (
              <>
                {error === "link" && <Notice icon={UserX} title="That link has expired or was already used">Request a new one below.</Notice>}
                <LoginForm next={safePath(typeof next === "string" ? next : null)} />
              </>
            )}
          </div>
          <p className="mt-10 text-sm text-muted">Just looking for deals? <Link href="/" className="font-semibold text-forest underline underline-offset-4">Browse offers</Link>, no account needed.</p>
        </div>
      </section>
    </main>
  );
}
