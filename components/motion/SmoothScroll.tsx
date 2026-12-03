"use client";
import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "./gsap";
import { fxIsStatic, useRichFx } from "./fx";

/**
 * Distance kept above an anchor target: header (64) + 16. Mirrors `scroll-padding-top` in globals.css,
 * which Lenis reads by itself — so it is only applied by hand on the native path.
 */
const ANCHOR_OFFSET = 80;

export type ScrollControl = {
  /** Freeze page scrolling (menu dialog open). No-op without Lenis — Radix Dialog locks native scroll itself. */
  stop: () => void;
  /** Resume page scrolling. */
  start: () => void;
  /** Scroll to an element, selector ("#contato") or y position. Elements land below the fixed header; `offset` adds extra px. */
  scrollTo: (target: string | number | HTMLElement, opts?: { immediate?: boolean; offset?: number }) => void;
  /** The Lenis instance when smooth scroll is active, otherwise null. */
  lenis: () => Lenis | null;
};

const noop: ScrollControl = { stop() {}, start() {}, scrollTo() {}, lenis: () => null };
const ScrollContext = createContext<ScrollControl>(noop);

/** Access stop/start/scrollTo from any client component under the root layout. */
export function useScrollControl(): ScrollControl {
  return useContext(ScrollContext);
}

/**
 * Lenis smooth scroll synced with gsap's ticker and ScrollTrigger.
 * Active only for data-fx auto/full on fine pointers; otherwise the page scrolls natively
 * (touch devices, lite, static). Anchor links work in both cases.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const enabled = useRichFx();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const lenis = new Lenis({
      autoRaf: false,
      lerp: 0.11,
      wheelMultiplier: 1,
      anchors: true,
      stopInertiaOnNavigate: true,
    });
    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(raf);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [enabled]);

  // Trigger positions depend on the webfonts' metrics.
  useEffect(() => {
    let alive = true;
    document.fonts?.ready.then(() => {
      if (alive) ScrollTrigger.refresh();
    });
    return () => {
      alive = false;
    };
  }, []);

  const api = useMemo<ScrollControl>(
    () => ({
      stop: () => lenisRef.current?.stop(),
      start: () => lenisRef.current?.start(),
      lenis: () => lenisRef.current,
      scrollTo: (target, opts) => {
        const offset = opts?.offset ?? 0;
        const lenis = lenisRef.current;
        if (lenis) {
          lenis.scrollTo(target, { offset, immediate: opts?.immediate });
          return;
        }
        const behavior: ScrollBehavior = opts?.immediate || fxIsStatic() ? "auto" : "smooth";
        if (typeof target === "number") {
          window.scrollTo({ top: target, behavior });
          return;
        }
        const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
        if (!el) return;
        const top = el.getBoundingClientRect().top + window.scrollY - ANCHOR_OFFSET + offset;
        window.scrollTo({ top: Math.max(0, top), behavior });
      },
    }),
    [],
  );

  return <ScrollContext.Provider value={api}>{children}</ScrollContext.Provider>;
}
