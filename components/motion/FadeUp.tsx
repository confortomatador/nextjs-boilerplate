"use client";
import { useRef, type HTMLAttributes, type ReactNode } from "react";
import { gsap, DUR, EASE } from "./gsap";
import { useEnter, type EnterOptions } from "./useEnter";

type Tag = "div" | "section" | "article" | "figure" | "li" | "ul" | "ol" | "p" | "aside" | "header" | "footer";

export type FadeUpProps = {
  as?: Tag;
  children: ReactNode;
  delay?: number;
  /** Travel distance in px. */
  y?: number;
  /** Animate the direct children one after another instead of the block as a whole. */
  stagger?: number;
} & EnterOptions &
  Omit<HTMLAttributes<HTMLElement>, "children" | "onLoad">;

/** Block entrance: short translateY + opacity. For paragraphs, lists, media captions — not for display text (use Reveal). */
export function FadeUp({ as = "div", children, delay = 0, y = 28, stagger, onLoad, margin, ...rest }: FadeUpProps) {
  const ref = useRef<HTMLDivElement>(null);
  // Polymorphic tag; typed as "div" so the ref and props line up.
  const Tag = as as "div";

  useEnter(
    ref,
    (el) => {
      const targets: Element[] = stagger ? Array.from(el.children) : [el];
      if (!targets.length) return;
      // opacity only — never visibility:hidden: the text must stay in the accessibility tree,
      // reachable by Tab and by find-in-page while it waits below the fold.
      gsap.set(targets, { y, opacity: 0 });
      let tween: gsap.core.Tween | null = null;
      return {
        play() {
          tween = gsap.to(targets, {
            y: 0,
            opacity: 1,
            duration: DUR.base,
            ease: EASE,
            delay,
            stagger: stagger ?? 0,
            clearProps: "transform,opacity",
          });
        },
        kill() {
          tween?.kill();
          gsap.set(targets, { clearProps: "transform,opacity" });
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
