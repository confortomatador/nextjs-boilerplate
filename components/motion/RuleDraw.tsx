"use client";
import { useRef } from "react";
import { cn } from "@/lib/cn";
import { gsap, DUR, EASE } from "./gsap";
import { useEnter, type EnterOptions } from "./useEnter";

export type RuleDrawProps = {
  className?: string;
  delay?: number;
} & EnterOptions;

/** A 2px rule that scales in from the left when it enters the viewport. Decorative (`aria-hidden`). */
export function RuleDraw({ className, delay = 0, onLoad, margin }: RuleDrawProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEnter(
    ref,
    (el) => {
      gsap.set(el, { scaleX: 0, transformOrigin: "0% 50%" });
      let tween: gsap.core.Tween | null = null;
      return {
        play() {
          tween = gsap.to(el, { scaleX: 1, duration: DUR.slow, ease: EASE, delay, clearProps: "transform" });
        },
        kill() {
          tween?.kill();
          gsap.set(el, { clearProps: "transform" });
        },
      };
    },
    { onLoad, margin },
  );

  return <div ref={ref} aria-hidden="true" className={cn("h-0 w-full border-t-2", className)} />;
}
