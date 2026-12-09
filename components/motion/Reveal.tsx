"use client";
import { useRef, type HTMLAttributes, type ReactNode } from "react";
import { gsap, SplitText, DUR, EASE } from "./gsap";
import { useEnter, type EnterOptions } from "./useEnter";

type Tag = "div" | "p" | "span" | "h1" | "h2" | "h3" | "h4" | "li" | "blockquote" | "figcaption";

export type RevealProps = {
  as?: Tag;
  children: ReactNode;
  /** Seconds before the first line moves. */
  delay?: number;
  /** Seconds between lines. */
  stagger?: number;
} & EnterOptions &
  Omit<HTMLAttributes<HTMLElement>, "children" | "onLoad">;

/**
 * Line-by-line mask reveal for display text (SplitText lines + translateY).
 * Server-renders plain text; splits only at runtime, and restores the original DOM when done.
 * Elements already on screen at load are left alone unless `onLoad="play"` — never use that on the hero H1.
 */
export function Reveal({ as = "div", children, delay = 0, stagger = 0.09, onLoad, margin, ...rest }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  // Polymorphic tag; typed as "div" so the ref and props line up.
  const Tag = as as "div";

  useEnter(
    ref,
    (el) => {
      let played = false;
      let tween: gsap.core.Tween | null = null;
      const split = SplitText.create(el, {
        type: "lines",
        mask: "lines",
        aria: "none",
        autoSplit: true,
        ignore: "[data-nosplit]",
        onSplit(self) {
          // Re-split (fonts loaded / resize) before the entrance: keep lines parked below their mask.
          if (!played) gsap.set(self.lines, { yPercent: 108 });
        },
      });
      return {
        play() {
          played = true;
          tween = gsap.to(split.lines, {
            yPercent: 0,
            duration: DUR.slow,
            ease: EASE,
            stagger,
            delay,
            onComplete: () => split.revert(),
          });
        },
        kill() {
          tween?.kill();
          split.revert();
        },
      };
    },
    { onLoad, margin },
  );

  return (
    <Tag ref={ref} {...rest}>
      {children}
    </Tag>
  );
}
