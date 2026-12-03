import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type MarqueeProps = {
  children: ReactNode;
  /** Seconds for one full loop. */
  duration?: number;
  reverse?: boolean;
  /** Space between items, any CSS length. */
  gap?: string;
  className?: string;
};

/**
 * Seamless horizontal marquee (CSS only, so it is a Server Component). The copy is duplicated once
 * with `aria-hidden`. Pauses on hover and keyboard focus; does not move in static mode / reduced motion.
 */
export function Marquee({ children, duration = 32, reverse, gap = "1.2em", className }: MarqueeProps) {
  const track = cn(
    "flex min-w-full shrink-0 items-center justify-around gap-(--marquee-gap) pr-(--marquee-gap) animate-marquee",
    "group-hover/marquee:[animation-play-state:paused] group-focus-within/marquee:[animation-play-state:paused]",
    reverse && "[animation-direction:reverse]",
  );
  return (
    <div
      data-marquee
      className={cn("group/marquee flex max-w-full overflow-hidden py-[0.14em] whitespace-nowrap", className)}
      style={{ "--marquee-duration": `${duration}s`, "--marquee-gap": gap } as CSSProperties}
    >
      <div data-marquee-track className={track}>
        {children}
      </div>
      <div data-marquee-track aria-hidden="true" className={track}>
        {children}
      </div>
    </div>
  );
}
