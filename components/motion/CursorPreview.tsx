"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { gsap, EASE } from "./gsap";
import { useRichFx } from "./fx";

export type CursorPreviewProps = {
  /** The list. Mark each hoverable row with `data-preview="<key>"`. */
  children: ReactNode;
  /** One preview per key (array index or object key). Rendered only on desktop fine pointers, never in the server HTML. */
  previews: ReactNode[] | Record<string, ReactNode>;
  className?: string;
  /** Classes for the floating box. Default: portrait 4:5 ink rectangle, ~22vw wide. */
  boxClassName?: string;
};

/**
 * A hard rectangle that follows the pointer (gsap.quickTo) while it is over rows marked with
 * `data-preview`. Desktop fine pointer + data-fx auto/full only; otherwise it renders just the children.
 * Purely decorative: `aria-hidden`, pointer-events none. Keyboard users lose nothing.
 */
export function CursorPreview({ children, previews, className, boxClassName }: CursorPreviewProps) {
  const enabled = useRichFx();
  const wrap = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const entries = Object.entries(previews);

  useEffect(() => {
    const root = wrap.current;
    const el = box.current;
    if (!enabled || !root || !el) return;

    gsap.set(el, { xPercent: -50, yPercent: -50, scale: 0.6, autoAlpha: 0 });
    const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3.out" });
    let active: string | null = null;
    let placed = false;

    const show = (key: string | null) => {
      if (key === active) return;
      active = key;
      el.querySelectorAll<HTMLElement>("[data-preview-slot]").forEach((slot) => {
        slot.style.visibility = slot.dataset.previewSlot === key ? "visible" : "hidden";
      });
      gsap.to(el, { scale: key ? 1 : 0.6, autoAlpha: key ? 1 : 0, duration: key ? 0.6 : 0.3, ease: EASE, overwrite: "auto" });
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const x = e.clientX + el.offsetWidth * 0.34;
      const y = e.clientY;
      if (!placed) {
        placed = true;
        gsap.set(el, { x, y });
      }
      xTo(x);
      yTo(y);
      const row = (e.target as Element | null)?.closest?.<HTMLElement>("[data-preview]");
      show(row && root.contains(row) ? (row.dataset.preview ?? null) : null);
    };
    const onLeave = () => show(null);

    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onLeave, { passive: true });
    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onLeave);
      gsap.killTweensOf(el);
    };
  }, [enabled]);

  return (
    <div ref={wrap} className={cn("relative", className)}>
      {children}
      {enabled ? (
        <div
          ref={box}
          aria-hidden="true"
          data-cursor-preview
          className={cn(
            "on-ink pointer-events-none invisible fixed left-0 top-0 z-40 aspect-[4/5] w-[clamp(200px,21vw,380px)] overflow-hidden",
            boxClassName,
          )}
        >
          {entries.map(([key, node]) => (
            <div key={key} data-preview-slot={key} className="absolute inset-0 [&>*]:size-full" style={{ visibility: "hidden" }}>
              {node}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
