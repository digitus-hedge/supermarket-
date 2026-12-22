import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { Badge, Card, Skeleton, type Tone } from "@/components/ui/misc";
import { SUBSCRIPTION_LABEL, type StoreStatus, type SubscriptionStatus } from "@/lib/constants";
import { type OfferState, offerState } from "@/lib/format";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, action }: { title: React.ReactNode; description?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl leading-[0.98] font-semibold sm:text-4xl">{title}</h1>
        {description && <p className="mt-1 text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** Counts in one strip, so the numbers read as a set. */
export function Stats({ items }: { items: { label: string; value: number; href: string; icon: LucideIcon; alert?: boolean }[] }) {
  return (
    <Card className={cn("grid grid-cols-2 gap-px overflow-hidden bg-line", items.length === 6 ? "sm:grid-cols-3 xl:grid-cols-6" : "lg:grid-cols-4")}>
      {items.map(({ label, value, href, icon: Icon, alert }) => (
        <Link key={label} href={href} className="group bg-white p-5 transition-colors hover:bg-cream">
          <span className="flex items-center gap-2 text-sm text-muted"><Icon className="size-4 shrink-0" aria-hidden />{label}</span>
          <span className={cn("mt-2 block font-display text-4xl leading-none font-semibold tabular-nums", alert && value > 0 ? "text-warn" : "text-forest")}>{value.toLocaleString("en-IN")}</span>
        </Link>
      ))}
    </Card>
  );
}

const STATE: Record<OfferState, [string, Tone]> = {
  live: ["Live", "green"], upcoming: ["Upcoming", "blue"], draft: ["Draft", "neutral"], expired: ["Expired", "red"],
};
export function OfferStateBadge({ offer, suspended }: { offer: Parameters<typeof offerState>[0]; suspended?: boolean }) {
  const state = offerState(offer);
  if (suspended && state === "live") return <Badge tone="amber">Hidden</Badge>;
  return <Badge tone={STATE[state][1]}>{STATE[state][0]}</Badge>;
}

export const StoreStatusBadge = ({ status }: { status: StoreStatus }) => (
  <Badge tone={status === "active" ? "green" : "red"}>{status === "active" ? "Active" : "Suspended"}</Badge>
);
export const SubscriptionBadge = ({ status }: { status: SubscriptionStatus }) => (
  <Badge tone={{ trial: "blue", active: "green", past_due: "amber", cancelled: "red" }[status] as Tone}>{SUBSCRIPTION_LABEL[status]}</Badge>
);

export function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="mb-3 h-9 w-56" /><Skeleton className="mb-8 h-5 w-80 max-w-full" />
      <Skeleton className="mb-6 h-28" /><Skeleton className="h-80" />
    </div>
  );
}
