import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A seamless scrolling band. The track holds the content twice and translates
 * by 50%, so the loop has no visible seam. Hovering or focusing inside pauses
 * it, which keeps links and prices readable.
 */
export function Marquee({ children, className, speed = "normal", label, gap }: {
  children: ReactNode;
  className?: string;
  speed?: "slow" | "normal" | "fast";
  /** Screen-reader name for the band; the duplicate copy is hidden from it. */
  label?: string;
  /** Spacing between items, as a CSS length. */
  gap?: string;
}) {
  return (
    <div
      className={cn("marquee", speed === "slow" && "marquee--slow", speed === "fast" && "marquee--fast", className)}
      style={gap ? { "--marquee-gap": gap } as React.CSSProperties : undefined}
      aria-label={label}
      role={label ? "region" : undefined}
    >
      <div className="marquee__track">
        <div className="marquee__group">{children}</div>
        <div className="marquee__group" aria-hidden>{children}</div>
      </div>
    </div>
  );
}
