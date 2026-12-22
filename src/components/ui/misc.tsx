import type { LucideIcon } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

/** Cards sit on paper with an ink hairline; hover is handled by callers. */
export const Card = ({ className, ...props }: React.ComponentProps<"section">) => (
  <section className={cn("rounded-3xl border-2 border-forest/12 bg-white shadow-card", className)} {...props} />
);

export function CardHeader({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 sm:px-6">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

const tones = {
  neutral: "bg-cream-deep text-ink",
  green: "bg-mint text-mint-deep",
  amber: "bg-warn-soft text-warn",
  red: "bg-danger-soft text-danger",
  blue: "bg-lime-soft text-ink",
};
export type Tone = keyof typeof tones;
export function Badge({ tone = "neutral", className, ...props }: React.ComponentProps<"span"> & { tone?: Tone }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap", tones[tone], className)} {...props} />;
}

export const Skeleton = ({ className }: { className?: string }) => (
  <div aria-hidden className={cn("animate-pulse rounded-xl bg-forest/8", className)} />
);

export function EmptyState({ icon: Icon, title, children, action, className }: {
  icon: LucideIcon; title: string; children?: React.ReactNode; action?: React.ReactNode; className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-14 text-center", className)}>
      <span className="grid size-14 place-items-center rounded-full bg-lime text-ink"><Icon className="size-6" aria-hidden /></span>
      <h3 className="mt-4 text-lg font-semibold">{title}</h3>
      {children && <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">{children}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function Notice({ tone = "amber", icon: Icon, title, children }: {
  tone?: "amber" | "red" | "green"; icon: LucideIcon; title: string; children?: React.ReactNode;
}) {
  return (
    <div role="status" className={cn("flex gap-3 rounded-2xl border-2 border-forest/10 p-4", tones[tone])}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="text-sm"><p className="font-bold">{title}</p>{children && <div className="mt-0.5 leading-relaxed">{children}</div>}</div>
    </div>
  );
}
