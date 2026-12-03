"use client";
import type { RefObject } from "react";
import { useGSAP } from "./gsap";
import { useFx } from "./fx";

export type EnterHandle = {
  /** Runs once, the first time the element enters the viewport. */
  play: () => void;
  /** Must restore the element to its natural, fully visible state. */
  kill?: () => void;
};

export type EnterOptions = {
  /**
   * What to do when the element is already on screen when it mounts.
   * "skip" (default) leaves it untouched — no flash, safe for LCP content.
   * "play" hides it and plays the entrance immediately.
   */
  onLoad?: "skip" | "play";
  /** IntersectionObserver rootMargin. Default: fire when 12% inside the viewport bottom. */
  margin?: string;
};

/**
 * Shared "enter the viewport once" lifecycle used by Reveal, FadeUp, RuleDraw and Depixelate.
 * - static mode: never calls `setup` (content stays as server-rendered).
 * - `setup` is where the hidden state is applied (by JS, at runtime).
 * - everything is reverted on unmount and whenever the fx mode changes.
 */
export function useEnter<T extends HTMLElement>(
  ref: RefObject<T | null>,
  setup: (el: T) => EnterHandle | void,
  { onLoad = "skip", margin = "0px 0px -12% 0px" }: EnterOptions = {},
) {
  const fx = useFx();
  useGSAP(
    () => {
      const el = ref.current;
      if (!el || fx === "static" || typeof IntersectionObserver === "undefined") return;
      const rect = el.getBoundingClientRect();
      const below = rect.top >= window.innerHeight;
      const above = rect.bottom <= 0;
      if (above || (!below && onLoad !== "play")) return;

      const handle = setup(el);
      if (!handle) return;

      let done = false;
      const io = new IntersectionObserver(
        (entries) => {
          if (done || !entries.some((e) => e.isIntersecting)) return;
          done = true;
          io.disconnect();
          handle.play();
        },
        { rootMargin: below ? margin : "0px" },
      );
      io.observe(el);

      return () => {
        io.disconnect();
        handle.kill?.();
      };
    },
    { dependencies: [fx, onLoad, margin], revertOnUpdate: true },
  );
}
