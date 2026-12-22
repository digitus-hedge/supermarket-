"use client";
import { ClipboardList, ExternalLink, Image as ImageIcon, LayoutDashboard, LogOut, MapPin, Menu, Plus, Settings, Store, Tag } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/actions/auth";
import { Logo } from "@/components/shared/logo";
import { Dialog, DialogTrigger, SheetContent } from "@/components/ui/dialog";
import { cn, initials } from "@/lib/utils";

const NAV = {
  admin: [
    { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/stores", label: "Stores", icon: Store },
    { href: "/admin/areas", label: "Areas", icon: MapPin },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ],
  tenant: [
    { href: "/supermarket/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/supermarket/offers", label: "Offers", icon: Tag },
    { href: "/supermarket/posters", label: "Posters", icon: ImageIcon },
    { href: "/supermarket/profile", label: "Store profile", icon: ClipboardList },
  ],
};

export function DashboardShell({ portal, name, subtitle, locked, children }: {
  portal: keyof typeof NAV; name: string; subtitle: string; locked?: boolean; children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = NAV[portal];
  const create = portal === "admin"
    ? { href: "/admin/stores/new", label: "Register store" }
    : { href: "/supermarket/offers/new", label: "New offer" };

  const nav = (
    <>
      <Link href={items[0]!.href} onClick={() => setOpen(false)} className="px-6 pt-6 pb-7"><Logo onDark /></Link>
      <nav aria-label="Main" className="grid gap-1 px-3">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}
              className={cn("flex h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors", active ? "bg-lime text-forest-deep" : "text-white/80 hover:bg-white/10 hover:text-white")}>
              <Icon className="size-4.5" aria-hidden />{label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto border-t border-white/12 p-3">
        <Link href="/" className="flex h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-medium text-white/75 hover:bg-white/10 hover:text-white"><ExternalLink className="size-4.5" aria-hidden />View shopper site</Link>
        <form action={signOut}>
          <button type="submit" className="flex h-11 w-full items-center gap-3 rounded-xl px-3.5 text-sm font-medium text-white/75 hover:bg-white/10 hover:text-white"><LogOut className="size-4.5" aria-hidden />Sign out</button>
        </form>
      </div>
    </>
  );

  return (
    <div className="flex-1 lg:pl-64">
      <a href="#main" className="sr-only z-50 rounded-lg bg-white px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-forest lg:flex">{nav}</aside>
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-cream/90 px-4 backdrop-blur sm:px-8">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger className="grid size-11 place-items-center rounded-xl hover:bg-forest/8 lg:hidden" aria-label="Open menu"><Menu className="size-5" /></DialogTrigger>
          <SheetContent title="Menu">{nav}</SheetContent>
        </Dialog>
        <div className="flex min-w-0 items-center gap-3">
          <span className="hidden size-9 shrink-0 place-items-center rounded-full bg-forest text-xs font-bold text-lime sm:grid" aria-hidden>{initials(name)}</span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-bold">{name}</p>
            <p className="truncate text-xs text-muted">{subtitle}</p>
          </div>
        </div>
        {!locked && <Link href={create.href} className="ml-auto inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-lime px-3.5 text-sm font-bold text-forest-deep hover:bg-[#b7dc58]"><Plus className="size-4" aria-hidden />{create.label}</Link>}
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-8 sm:py-9">{children}</main>
    </div>
  );
}
