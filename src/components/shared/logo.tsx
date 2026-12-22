import { cn } from "@/lib/utils";

export function Logo({ onDark, className }: { onDark?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-xl font-extrabold tracking-tight", onDark ? "text-white" : "text-forest", className)}>
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="9" fill={onDark ? "#C5E86C" : "#153C32"} />
        <path d="M6 17h5l2.6-7 4.6 13 2.8-6H26" fill="none" stroke={onDark ? "#153C32" : "#C5E86C"} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      KadaPulse
    </span>
  );
}
