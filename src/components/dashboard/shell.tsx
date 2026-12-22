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

/**
 * Each portal gets its own identity so they never read as one app:
 * the platform admin runs on an ink console with flame accents,
 * the store workspace stays on paper with acid accents.
 */
const THEME = {
  admin: {
    side: "bg-forest text-white",
    active: "bg-flame text-ink",
    idle: "text-white/75 hover:bg-white/10 hover:text-white",
    badge: "bg-flame text-ink",
    label: "Platform admin",
    create: "bg-flame text-ink hover:bg-[#e04d28]",
    header: "border-line bg-white/95",
    menuButton: "hover:bg-forest/8",
    logoDark: true,
    avatar: "bg-flame text-ink",
  },
  tenant: {
    side: "bg-cream border-r-2 border-forest/12 text-ink",
    active: "bg-lime text-ink",
    idle: "text-ink/75 hover:bg-cream-deep hover:text-ink",
    badge: "bg-lime text-ink",
    label: "Store workspace",
    create: "bg-lime text-ink hover:bg-[#dcf55f]",
    header: "border-line bg-cream/92",
    menuButton: "hover:bg-forest/8",
    logoDark: false,
    avatar: "bg-forest text-lime",
  },
} as const;

export function DashboardShell({ portal, name, subtitle, locked, children }: {
  portal: keyof typeof NAV; name: string; subtitle: string; locked?: boolean; children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = NAV[portal];
  const theme = THEME[portal];
  const create = portal === "admin"
    ? { href: "/admin/stores/new", label: "Register store" }
    : { href: "/supermarket/offers/new", label: "New offer" };

  const nav = (
    <>
      <Link href={items[0]!.href} onClick={() => setOpen(false)} className="flex flex-col items-start gap-3 px-6 pt-6 pb-6">
        <Logo onDark={theme.logoDark} />
        <span className={cn("rounded-full px-2.5 py-1 label whitespace-nowrap", theme.badge)}>{theme.label}</span>
      </Link>
      <nav aria-label="Main" className="grid gap-1 px-3">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}
              className={cn("flex h-11 items-center gap-3 rounded-full px-4 text-sm font-semibold transition-colors", active ? theme.active : theme.idle)}>
              <Icon className="size-4.5" aria-hidden />{label}
            </Link>
          );
        })}
      </nav>
      <div className={cn("mt-auto p-3", portal === "admin" ? "border-t border-white/15" : "border-t border-line")}>
        <Link href="/" className={cn("flex h-11 items-center gap-3 rounded-full px-4 text-sm font-medium transition-colors", theme.idle)}><ExternalLink className="size-4.5" aria-hidden />View shopper site</Link>
        <form action={signOut}>
          <button type="submit" className={cn("flex h-11 w-full items-center gap-3 rounded-full px-4 text-sm font-medium transition-colors", theme.idle)}><LogOut className="size-4.5" aria-hidden />Sign out</button>
        </form>
      </div>
    </>
  );

  return (
    <div className="flex-1 lg:pl-64">
      <a href="#main" className="sr-only z-50 rounded-lg bg-white px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
      <aside className={cn("fixed inset-y-0 left-0 hidden w-64 flex-col lg:flex", theme.side)}>{nav}</aside>
      <header className={cn("sticky top-0 z-30 flex h-16 items-center gap-3 border-b px-4 backdrop-blur sm:px-8", theme.header)}>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger className={cn("grid size-11 place-items-center rounded-full lg:hidden", theme.menuButton)} aria-label="Open menu"><Menu className="size-5" /></DialogTrigger>
          <SheetContent title="Menu">{nav}</SheetContent>
        </Dialog>
        <div className="flex min-w-0 items-center gap-3">
          <span className={cn("hidden size-9 shrink-0 place-items-center rounded-full text-xs font-bold sm:grid", theme.avatar)} aria-hidden>{initials(name)}</span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-bold">{name}</p>
            <p className="truncate text-xs text-muted">{subtitle}</p>
          </div>
        </div>
        {!locked && (
          <Link href={create.href} className={cn("ml-auto inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-bold transition-colors", theme.create)}>
            <Plus className="size-4" aria-hidden />{create.label}
          </Link>
        )}
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-8 sm:py-9">{children}</main>
    </div>
  );
}
