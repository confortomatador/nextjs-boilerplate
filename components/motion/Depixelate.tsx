"use client";
import { useRef, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { gsap } from "./gsap";
import { useEnter, type EnterOptions } from "./useEnter";

export type DepixelateProps = {
  children: ReactNode;
  className?: string;
  /**
   * "auto"   — if the first `canvas`, `img` or `video` inside can be sampled, it resolves from coarse
   *            blocks to sharp; otherwise falls back to "blocks".
   * "blocks" — works over ANY children (SVG, DOM, WebGL): surface-coloured blocks dissolve away in steps.
   */
  mode?: "auto" | "blocks";
  /** Seconds. */
  duration?: number;
  /** Block columns at the coarsest level. */
  columns?: number;
  /** Cover colour for "blocks". Defaults to the surface behind the block (`--surface`). */
  color?: string;
} & EnterOptions &
  Omit<ComponentPropsWithoutRef<"div">, "children" | "className" | "color" | "onLoad">;

type Source = HTMLCanvasElement | HTMLImageElement | HTMLVideoElement;

function sourceSize(s: Source): [number, number] {
  if (s instanceof HTMLImageElement) return [s.naturalWidth, s.naturalHeight];
  if (s instanceof HTMLVideoElement) return [s.videoWidth, s.videoHeight];
  return [s.width, s.height];
}

/**
 * Media reveals from coarse pixels to sharp when it enters the viewport.
 * The overlay canvas is created by JS at runtime: static mode, no-JS and content already on screen
 * at load (unless `onLoad="play"`) simply show the sharp media.
 */
export function Depixelate({ children, className, mode = "auto", duration = 1, columns = 10, color, onLoad, margin, ...rest }: DepixelateProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEnter(
    ref,
    (el) => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      const overlay = document.createElement("canvas");
      overlay.setAttribute("aria-hidden", "true");
      overlay.dataset.depixelate = "";
      overlay.style.cssText =
        "position:absolute;inset:0;width:100%;height:100%;z-index:5;pointer-events:none;image-rendering:pixelated;";
      const ctx = overlay.getContext("2d");
      if (!ctx) return;

      const cover = color || getComputedStyle(el.parentElement ?? el).getPropertyValue("--surface").trim() || "#f5f5ea";
      const src = mode === "auto" ? el.querySelector<Source>("canvas:not([data-depixelate]),img,video") : null;
      const ratio = h / w;
      // Coarse → fine. The last level is fine enough that removing the overlay is not noticeable.
      const levels = [columns, columns * 2, columns * 4, columns * 8, columns * 16].filter((c) => c <= w / 3);
      if (!levels.length) levels.push(columns);

      const fill = () => {
        overlay.width = columns;
        overlay.height = Math.max(1, Math.round(columns * ratio));
        ctx.fillStyle = cover;
        ctx.fillRect(0, 0, overlay.width, overlay.height);
      };

      /** Draws the source, object-fit: cover, at `cols` blocks wide. Returns false when it cannot be sampled. */
      const sample = (cols: number) => {
        if (!src) return false;
        const [sw, sh] = sourceSize(src);
        if (!sw || !sh) return false;
        const rows = Math.max(1, Math.round(cols * ratio));
        if (overlay.width !== cols || overlay.height !== rows) {
          overlay.width = cols;
          overlay.height = rows;
        }
        const scale = Math.max(cols / sw, rows / sh);
        const cw = cols / scale;
        const ch = rows / scale;
        try {
          ctx.imageSmoothingEnabled = true;
          ctx.clearRect(0, 0, cols, rows);
          ctx.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, cols, rows);
          return true;
        } catch {
          return false;
        }
      };

      /** Some sources (e.g. SVG images without intrinsic size) draw nothing: detect it and fall back to blocks. */
      const drewSomething = () => {
        try {
          const data = ctx.getImageData(0, 0, overlay.width, overlay.height).data;
          for (let i = 3; i < data.length; i += 4) if (data[i] > 0) return true;
          return false;
        } catch {
          return true; // cross-origin source: pixels are there, just not readable
        }
      };

      fill();
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      el.appendChild(overlay);

      let tween: gsap.core.Tween | null = null;
      const remove = () => {
        tween?.kill();
        overlay.remove();
      };

      return {
        play() {
          const state = { p: 0 };
          if (sample(levels[0]) && drewSomething()) {
            // Pixel mode: step through the resolution levels, redrawing so live canvases keep moving.
            tween = gsap.to(state, {
              p: 1,
              duration,
              ease: "none",
              onUpdate: () => {
                const i = Math.min(levels.length - 1, Math.floor(state.p * levels.length));
                if (!sample(levels[i])) remove();
              },
              onComplete: remove,
            });
            return;
          }
          // Block mode: clear cells in a random order, in discrete steps.
          const cols = Math.min(columns * 2, Math.max(columns, Math.floor(w / 24)));
          const rows = Math.max(1, Math.round(cols * ratio));
          overlay.width = cols;
          overlay.height = rows;
          ctx.fillStyle = cover;
          ctx.fillRect(0, 0, cols, rows);
          const order = Array.from({ length: cols * rows }, (_, i) => i);
          for (let i = order.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [order[i], order[j]] = [order[j], order[i]];
          }
          let cleared = 0;
          const steps = 9;
          tween = gsap.to(state, {
            p: 1,
            duration,
            ease: `steps(${steps})`,
            onUpdate: () => {
              const upTo = Math.floor(state.p * order.length);
              for (; cleared < upTo; cleared++) {
                const i = order[cleared];
                ctx.clearRect(i % cols, Math.floor(i / cols), 1, 1);
              }
            },
            onComplete: remove,
          });
        },
        kill: remove,
      };
    },
    { onLoad, margin },
  );

  return (
    <div ref={ref} className={cn("relative", className)} {...rest}>
      {children}
    </div>
  );
}
