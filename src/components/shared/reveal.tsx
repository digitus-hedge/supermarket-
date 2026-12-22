"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Scroll reveal: content is hidden until it enters the viewport, then plays
 * once. Reduced-motion users and visitors with JavaScript off always see it
 * immediately (the root layout ships a <noscript> fallback).
 */
export function Reveal({ children, className, direction = "up", delay, once = true }: {
  children: ReactNode;
  className?: string;
  direction?: "up" | "left" | "pop";
  /** Seconds to wait before the animation starts, for staggering a row. */
  delay?: number;
  once?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const show = () => el.classList.add("in-view");
    if (typeof IntersectionObserver === "undefined") { show(); return; }
    // Anything already on screen at mount reveals at once, so an instant jump
    // (End key, deep link, restored scroll) never leaves a blank block.
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight;
    if (rect.top < vh && rect.bottom > 0) {
      show();
      if (once) return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("in-view");
          if (once) observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -5% 0px", threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [once]);

  return (
    <div
      ref={ref}
      data-reveal={direction}
      style={delay ? { animationDelay: `${delay}s` } : undefined}
      className={cn(className)}
    >
      {children}
    </div>
  );
}
