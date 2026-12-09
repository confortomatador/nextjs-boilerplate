import type { CSSProperties } from "react";
import type { Motif as MotifName } from "@/lib/verticals";
import { cn } from "@/lib/cn";

/**
 * The seven vertical motifs, redrawn as Echo pictos: monoline, stroke 1.5 on a 24-unit grid,
 * butt caps, mitred joins, currentColor. Our own drawings.
 *
 * `<Motif>` is an inline glyph (sits in a text line like `<Picto>`); `<MotifShape>` is the bare
 * geometry for use inside another `<svg>` (the constellation nodes).
 */
const SHAPES: Record<MotifName, string> = {
  /** Two people side by side: a voice and the audience that trusts it. */
  humans: "M5.4 7a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0M2.5 20v-2.5a5.5 5.5 0 0 1 11 0V20M14.6 9a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0M16 14.4a4.6 4.6 0 0 1 5.5 4.5V20",
  /** One source branching into three end points: an affiliate network. */
  branches: "M2 12h13M8 12V5h7M8 12v7h7M15 3h4v4h-4zM15 10h4v4h-4zM15 17h4v4h-4z",
  /** Three wavefronts leaving a point: a message spreading through the press. */
  waves: "M3 10.5h3v3H3zM10 7.5a6.4 6.4 0 0 1 0 9M14.5 4.5a10.6 10.6 0 0 1 0 15M19 1.5a14.8 14.8 0 0 1 0 21",
  /** Four paths meeting in one place: people gathered around an experience. */
  converge: "M2.5 2.5l6.8 6.8M21.5 2.5l-6.8 6.8M2.5 21.5l6.8-6.8M21.5 21.5l-6.8-6.8M9.3 9.3h5.4v5.4H9.3z",
  /** Two brands joined by an arch. */
  bridge: "M2 14h6v6H2zM16 14h6v6h-6zM5 14v-1a7 7 0 0 1 14 0v1",
  /** Something new rising above the line. */
  emerge: "M2 19h20M5.5 19a6.5 6.5 0 0 1 13 0M12 9V2M8.5 5.5 12 2l3.5 3.5",
  /** Beams fanning out from a source: media reaching further. */
  beams: "M2 9.5h5v5H2zM7 12h15M7 10.6 21 4M7 13.4 21 20",
};

export const MOTIF_NAMES = Object.keys(SHAPES) as MotifName[];

/** Bare geometry on a 24 × 24 grid. Place it with a parent `<g transform>`; inherits stroke settings. */
export function MotifShape({ motif }: { motif: MotifName }) {
  return <path d={SHAPES[motif]} />;
}

export type MotifProps = {
  motif: MotifName;
  /** Accessible name. Omit for decorative use (default: hidden from assistive tech). */
  title?: string;
  className?: string;
  style?: CSSProperties;
};

/** Inline motif glyph, 0.74em tall like `<Picto>`. Resize with `h-[…em]`. */
export function Motif({ motif, title, className, style }: MotifProps) {
  return (
    <svg
      data-nosplit=""
      data-motif={motif}
      viewBox="0 0 24 24"
      width={24}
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
      className={cn("inline-block h-[0.74em] w-auto shrink-0 overflow-visible align-[-0.04em]", className)}
      style={style}
    >
      <MotifShape motif={motif} />
    </svg>
  );
}
