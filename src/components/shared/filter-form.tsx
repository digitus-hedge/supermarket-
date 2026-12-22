"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useEffectEvent, useRef, useState, useTransition } from "react";
import { cn } from "@/lib/utils";

/**
 * A GET form that also applies changes as they happen. Filters live in the URL,
 * so results can be bookmarked, and the form still submits without JavaScript.
 */
export function FilterForm({ children, className, label }: { children: React.ReactNode; className?: string; label: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [pending, start] = useTransition();

  // When the URL changes some other way (a "Clear filters" link, the back
  // button), rebuild the fields from it. Changes made here are left alone, so
  // typing never loses focus.
  const current = useSearchParams().toString();
  const [sync, setSync] = useState({ seen: current, own: [] as string[], key: 0 });
  if (current !== sync.seen) {
    const mine = sync.own.indexOf(current);
    setSync({ seen: current, own: mine < 0 ? [] : sync.own.slice(mine + 1), key: sync.key + (mine < 0 ? 1 : 0) });
  }

  function read() {
    const query = new URLSearchParams();
    for (const [key, value] of new FormData(form.current!)) if (typeof value === "string" && value.trim()) query.set(key, value.trim());
    return query;
  }

  function apply() {
    clearTimeout(timer.current);
    const query = read();
    setSync((s) => ({ ...s, own: [...s.own, query.toString()] }));
    start(() => router.replace(`${pathname}${query.size ? `?${query}` : ""}`, { scroll: false }));
  }

  // On a slow connection someone can change a filter before this component is
  // interactive. No event reaches React then, so check once on arrival.
  const catchUp = useEffectEvent(() => {
    const url = new URLSearchParams(current);
    const fields = new Set([...form.current!.elements].map((el) => el.getAttribute("name")).filter((name) => name !== null));
    const query = read();
    if ([...fields].some((name) => (query.get(name) ?? "") !== (url.get(name)?.trim() ?? ""))) apply();
  });
  useEffect(() => catchUp(), []);

  return (
    <form ref={form} role="search" autoComplete="off" aria-label={label} aria-busy={pending} className={cn("transition-opacity", pending && "opacity-70", className)}
      onSubmit={(e) => { e.preventDefault(); apply(); }}
      onChange={(e) => {
        const text = e.target instanceof HTMLInputElement && e.target.type === "search";
        clearTimeout(timer.current);
        timer.current = setTimeout(apply, text ? 350 : 0);
      }}>
      <Fragment key={sync.key}>{children}</Fragment>
    </form>
  );
}
