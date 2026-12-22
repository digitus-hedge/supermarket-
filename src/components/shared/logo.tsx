import { cn } from "@/lib/utils";

/**
 * Offerly identity, drawn in Tap's language: an ink plate, an acid price tag
 * with a punched hole. The tag silhouette matches the `price-tag` clip-path
 * used on offer prices, so the mark and the price language agree.
 */
export function Logo({ onDark, className }: { onDark?: boolean; className?: string }) {
  const plate = onDark ? "#E9FF70" : "#171713";
  const tag = onDark ? "#171713" : "#E9FF70";
  return (
    <span className={cn("inline-flex items-center gap-2.5 font-display text-[1.35rem] leading-none font-semibold tracking-[-0.01em]", onDark ? "text-white" : "text-ink", className)}>
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="9" fill={plate} />
        <path
          d="M5.5 16 14.6 5.6 H26 a1.4 1.4 0 0 1 1.4 1.4 v11.1 L17.9 27 a1.4 1.4 0 0 1-2 0 Z"
          fill={tag} stroke={tag} strokeWidth="2.4" strokeLinejoin="round"
        />
        <circle cx="21.6" cy="11.4" r="2.5" fill={plate} />
      </svg>
      Offerly
    </span>
  );
}
