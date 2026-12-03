"use client";
import { useEffect, useRef } from "react";
import { fxIsStatic } from "./fx";

export type ShuffleProps = {
  /** Plain text only. */
  children: string;
  className?: string;
};

function scramble(text: string, lockedUntil: number) {
  const chars = Array.from(text);
  const pool: string[] = [];
  for (let i = lockedUntil; i < chars.length; i++) if (chars[i].trim()) pool.push(chars[i]);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  let k = 0;
  for (let i = lockedUntil; i < chars.length; i++) if (chars[i].trim()) chars[i] = pool[k++];
  return chars.join("");
}

/**
 * Shuffles its own letters, then settles left-to-right back to the exact text, when the nearest
 * `a`, `button` or `[data-shuffle-trigger]` ancestor (or the span itself) is hovered with a mouse
 * or receives keyboard focus. While it runs, assistive tech reads a hidden copy of the real text.
 * No-op in static mode; plain `<span>text</span>` without JS.
 */
export function Shuffle({ children, className }: ShuffleProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const text = children;
    const host = el.closest<HTMLElement>("a,button,[data-shuffle-trigger]") ?? el;
    let raf = 0;
    let running = false;

    const restore = () => {
      cancelAnimationFrame(raf);
      running = false;
      el.textContent = text;
    };

    const run = () => {
      if (running || fxIsStatic() || text.length < 2) return;
      running = true;
      const sr = document.createElement("span");
      sr.className = "sr-only";
      sr.textContent = text;
      const out = document.createElement("span");
      out.setAttribute("aria-hidden", "true");
      out.textContent = text;
      el.replaceChildren(sr, out);

      const total = Array.from(text).length;
      const duration = Math.min(640, 260 + total * 16);
      const start = performance.now();
      let lastStep = -1;
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        if (p >= 1) {
          restore();
          return;
        }
        const step = Math.floor((now - start) / 45);
        if (step !== lastStep) {
          lastStep = step;
          out.textContent = scramble(text, Math.floor(p * p * total));
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === "mouse") run();
    };
    const onFocus = () => {
      if (host.matches(":focus-visible")) run();
    };
    host.addEventListener("pointerenter", onEnter);
    host.addEventListener("focus", onFocus);
    return () => {
      host.removeEventListener("pointerenter", onEnter);
      host.removeEventListener("focus", onFocus);
      if (running) restore();
    };
  }, [children]);

  return (
    // Keyed by the text: the effect rewrites this span's DOM, so a changed label must remount it.
    <span key={children} ref={ref} className={className}>
      {children}
    </span>
  );
}
