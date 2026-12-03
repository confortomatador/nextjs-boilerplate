import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Echo pictograms — our own drawings. Monoline (stroke 1.5 on a 24-unit grid), 1em tall,
 * currentColor, meant to sit INSIDE display text like a glyph.
 */
const PICTOS = {
  /** Brand mark: the pixel cross (a plus drawn as an outline of five pixels). */
  "pixel-cross": { w: 24, d: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" },
  /** Four-point star with concave sides. */
  star4: { w: 24, d: "M12 2c.7 6.2 3.8 9.3 10 10-6.2.7-9.3 3.8-10 10-.7-6.2-3.8-9.3-10-10 6.2-.7 9.3-3.8 10-10z" },
  /** Segmented ring (eight dashes). Drawn with a dash array, see below. */
  ring: { w: 24, d: "" },
  /** Echo arcs: a source point and three widening wavefronts. */
  arcs: { w: 24, d: "M5 8.6a4.8 4.8 0 0 1 0 6.8M11 5a9.9 9.9 0 0 1 0 14M17 1.6a14.7 14.7 0 0 1 0 20.8" },
  /** Two crossing waves. */
  waves: { w: 34, d: "M2 12c3.75-10 7.5-10 15 0s11.25 10 15 0M2 12c3.75 10 7.5 10 15 0s11.25-10 15 0" },
  /** Asterisk-like burst: the pixel cross throwing four diagonal rays. */
  burst: { w: 24, d: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6zM9 9 4 4M15 9l5-5M15 15l5 5M9 15l-5 5" },
  "arrow-right": { w: 24, d: "M2 12h19M14 5l7 7-7 7" },
  "arrow-up-right": { w: 24, d: "M5 19 19 5M8 5h11v11" },
  "arrow-down": { w: 24, d: "M12 2v19M5 14l7 7 7-7" },
  "arrow-left": { w: 24, d: "M22 12H3M10 5l-7 7 7 7" },
  plus: { w: 24, d: "M12 3v18M3 12h18" },
  minus: { w: 24, d: "M3 12h18" },
  close: { w: 24, d: "M4.5 4.5l15 15M19.5 4.5l-15 15" },
  check: { w: 24, d: "M4 12.5l5.5 5.5L20 6.5" },
} as const;

export type PictoName = keyof typeof PICTOS;
export const PICTO_NAMES = Object.keys(PICTOS) as PictoName[];

export type PictoProps = {
  name: PictoName;
  /** Superscript placement (half size, raised) — e.g. after the last word of a statement. */
  sup?: boolean;
  /** Accessible name. Omit for decorative pictos (default: hidden from assistive tech). */
  title?: string;
  className?: string;
  style?: CSSProperties;
};

export function Picto({ name, sup, title, className, style }: PictoProps) {
  const p = PICTOS[name];
  return (
    <svg
      data-nosplit=""
      data-picto={name}
      viewBox={`0 0 ${p.w} 24`}
      width={p.w}
      height={24}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="butt"
      strokeLinejoin="miter"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      className={cn(
        "inline-block h-[0.74em] w-auto shrink-0 overflow-visible align-[-0.04em]",
        sup && "h-[0.42em] align-[0.52em]",
        className,
      )}
      style={style}
    >
      {name === "ring" ? (
        <circle cx="12" cy="12" r="9.5" strokeDasharray="5.46 2" strokeDashoffset="2.73" />
      ) : (
        <path d={p.d} />
      )}
    </svg>
  );
}

export type PictoBoxCell = string | string[];

export type PictoBoxProps = {
  /**
   * Columns, left to right, separated by vertical rules. A column given as an array is stacked
   * top to bottom with horizontal rules: `["INF", ["CRI", "NEG"]]` → [ INF | CRI / NEG ].
   * Omit and pass `children` for a single-cell box.
   */
  cells?: PictoBoxCell[];
  children?: ReactNode;
  /** Spoken replacement for the abbreviations. Without it the box is hidden from assistive tech. */
  label?: string;
  /** Superscript placement. */
  sup?: boolean;
  className?: string;
};

/**
 * Boxed micro-label: a ruled box with tiny caps grotesk 500, sized relative to the surrounding
 * text (drop it inside a `voice-display` / `voice-mega` / `voice-ui` line).
 */
export function PictoBox({ cells, children, label, sup, className }: PictoBoxProps) {
  const cols: PictoBoxCell[] = cells ?? [];
  return (
    <span
      data-nosplit=""
      data-pictobox=""
      className={cn(
        "relative inline-flex h-[0.74em] items-stretch align-[-0.04em] font-sans font-medium uppercase not-italic leading-none tracking-[0.02em] whitespace-nowrap",
        sup ? "h-[0.46em] border-[max(1.5px,0.026em)] align-[0.5em]" : "border-[max(1.5px,0.036em)]",
        className,
      )}
    >
      {label ? <span className="sr-only">{label}</span> : null}
      <span aria-hidden="true" className="flex items-stretch">
        {cells ? (
          cols.map((col, i) => (
            <span
              key={i}
              className={cn("flex flex-col items-stretch", i > 0 && (sup ? "border-l-[max(1.5px,0.026em)]" : "border-l-[max(1.5px,0.036em)]"))}
            >
              {(Array.isArray(col) ? col : [col]).map((cell, j, arr) => (
                <span
                  key={j}
                  className={cn(
                    "flex flex-1 items-center justify-center px-[0.16em]",
                    arr.length > 1 ? "text-[0.2em]" : sup ? "text-[0.2em]" : "text-[0.26em]",
                    j > 0 && (sup ? "border-t-[max(1.5px,0.13em)]" : "border-t-[max(1.5px,0.18em)]"),
                  )}
                >
                  <span className={arr.length > 1 ? "px-[0.35em]" : "px-[0.3em]"}>{cell}</span>
                </span>
              ))}
            </span>
          ))
        ) : (
          <span className={cn("flex items-center justify-center px-[0.16em]", sup ? "text-[0.2em]" : "text-[0.26em]")}>
            <span className="px-[0.3em]">{children}</span>
          </span>
        )}
      </span>
    </span>
  );
}
