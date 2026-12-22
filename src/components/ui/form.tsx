"use client";
import { ChevronDown } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

const control =
  "w-full rounded-xl border border-line bg-white px-3.5 text-base text-ink transition-colors placeholder:text-muted/70 hover:border-forest/35 focus-visible:border-forest-soft focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest-soft/40 disabled:cursor-not-allowed disabled:bg-cream-deep disabled:text-muted aria-invalid:border-danger sm:text-sm";

export const Input = ({ className, ...props }: React.ComponentProps<"input">) => (
  <input className={cn(control, "h-11", className)} {...props} />
);
export const Textarea = ({ className, ...props }: React.ComponentProps<"textarea">) => (
  <textarea className={cn(control, "min-h-24 py-2.5 leading-relaxed", className)} {...props} />
);
/** Native select: the best picker on phones and fully keyboard accessible. */
export const Select = ({ className, children, ...props }: React.ComponentProps<"select">) => (
  <span className="relative block">
    <select className={cn(control, "h-11 appearance-none pr-9", className)} {...props}>{children}</select>
    <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
  </span>
);

export function Label({ className, ...props }: React.ComponentProps<"label">) {
  return <label className={cn("text-sm font-semibold text-ink", className)} {...props} />;
}

/** Label, control, hint and error, wired together for assistive technology. For client components only. */
export function Field({ label, error, hint, optional, className, children }: {
  label: string; error?: string; hint?: React.ReactNode; optional?: boolean; className?: string;
  children: React.ReactElement<{ id?: string; "aria-invalid"?: boolean; "aria-describedby"?: string }>;
}) {
  const id = React.useId();
  const note = error ?? hint;
  return (
    <div className={cn("grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-1.5", className)}>
      <Label htmlFor={id}>{label}{optional && <span className="ml-1.5 font-normal text-muted">Optional</span>}</Label>
      {React.cloneElement(children, { id, "aria-invalid": error ? true : undefined, "aria-describedby": note ? `${id}-note` : undefined })}
      {note && <p id={`${id}-note`} role={error ? "alert" : undefined} className={cn("text-sm", error ? "text-danger" : "text-muted")}>{note}</p>}
    </div>
  );
}
