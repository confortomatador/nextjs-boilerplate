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
 * - the entrance also plays as soon as focus lands inside the element (a focused control is never
 *   left transparent), and printing restores the natural state of everything still waiting.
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
      let killed = false;
      const kill = () => {
        if (killed) return;
        killed = true;
        handle.kill?.();
      };
      const release = () => {
        io.disconnect();
        el.removeEventListener("focusin", fire);
        window.removeEventListener("beforeprint", onPrint);
      };
      const fire = () => {
        if (done) return;
        done = true;
        release();
        handle.play();
      };
      /** Paper has no scroll: whatever has not entered yet is shown as it is. */
      const onPrint = () => {
        if (done) return;
        done = true;
        release();
        kill();
      };
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) fire();
        },
        { rootMargin: below ? margin : "0px" },
      );
      io.observe(el);
      el.addEventListener("focusin", fire);
      window.addEventListener("beforeprint", onPrint);

      return () => {
        release();
        kill();
      };
    },
    { dependencies: [fx, onLoad, margin], revertOnUpdate: true },
  );
}
