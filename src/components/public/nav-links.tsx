"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex gap-1">
      {[["/offers", "Offers"], ["/stores", "Stores"]].map(([href, label]) => {
        const active = pathname.startsWith(href!);
        return <Link key={href} href={href!} aria-current={active ? "page" : undefined} className={cn("inline-flex h-11 items-center rounded-xl px-3.5 text-sm font-semibold", active ? "bg-forest text-white" : "hover:bg-forest/8")}>{label}</Link>;
      })}
    </nav>
  );
}
