"use client";
import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import Lenis from "lenis";
import { gsap } from "./gsap";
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
 * Deep links on load ("/#contato"). The browser jumps to the hash before fonts and hydration have
 * settled the layout (webfont metrics, the Constellation opening its first panel on desktop), so the
 * target can end up hundreds of px away. While the page is still settling — and only until the
 * visitor touches the scroll — the target is put back under the header whenever it drifts.
 * With Lenis the jump goes through it (it applies `scroll-padding-top` itself); on the native path
 * (touch, lite, static) it is an instant `window.scrollTo`, which also cancels the browser's own CSS
 * smooth scroll towards the position the target had before the layout settled. Returns the cleanup.
 */
function landOnHash(lenis: Lenis | null): () => void {
  let el: HTMLElement | null = null;
  try {
    const id = decodeURIComponent(window.location.hash.slice(1));
    el = id ? document.getElementById(id) : null;
  } catch {}
  // `data-touched` is set by the boot script on the first input, even before hydration.
  if (!el || document.documentElement.dataset.touched) return () => {};
  const target = el;

  let alive = true;
  let raf = 0;
  let timer = 0;
  let ro: ResizeObserver | null = null;
  const INPUT = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

  const land = () => {
    if (!alive || !target.isConnected) return;
    const top = target.getBoundingClientRect().top;
    if (Math.abs(top - ANCHOR_OFFSET) <= 4) return;
    if (lenis) lenis.scrollTo(target, { immediate: true, force: true });
    else window.scrollTo({ top: Math.max(0, top + window.scrollY - ANCHOR_OFFSET), behavior: "instant" });
  };
  /** Two frames: let the layout that triggered us be painted first. */
  const soon = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(land);
    });
  };
  const stop = () => {
    if (!alive) return;
    alive = false;
    cancelAnimationFrame(raf);
    window.clearTimeout(timer);
    ro?.disconnect();
    window.removeEventListener("load", onLoad);
    INPUT.forEach((t) => window.removeEventListener(t, stop));
  };
  /** The page is complete: one last correction, then keep watching for a short settling window. */
  const onLoad = () => {
    soon();
    window.clearTimeout(timer);
    timer = window.setTimeout(stop, 2500);
  };

  INPUT.forEach((t) => window.addEventListener(t, stop, { passive: true }));
  if (typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(soon);
    ro.observe(document.body);
  }
  soon();
  document.fonts?.ready.then(() => alive && soon()).catch(() => {});
  if (document.readyState === "complete") onLoad();
  else window.addEventListener("load", onLoad);
  return stop;
}

/**
 * Lenis smooth scroll driven by gsap's ticker (entrances use IntersectionObserver, see useEnter).
 * Active only for data-fx auto/full on fine pointers; otherwise the page scrolls natively
 * (touch devices, lite, static). Anchor links work in both cases.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const enabled = useRichFx();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    // Native scrolling (touch, lite, static): only the deep-link landing needs a hand.
    if (!enabled) return landOnHash(null);
    const lenis = new Lenis({
      autoRaf: false,
      lerp: 0.11,
      wheelMultiplier: 1,
      anchors: true,
      stopInertiaOnNavigate: true,
    });
    lenisRef.current = lenis;
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    const releaseHash = landOnHash(lenis);
    return () => {
      releaseHash();
      gsap.ticker.remove(raf);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [enabled]);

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
