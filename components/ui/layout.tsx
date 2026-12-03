import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { RuleDraw } from "@/components/motion/RuleDraw";

type Poly<T extends ElementType, P = object> = P & {
  as?: T;
  className?: string;
  children?: ReactNode;
} & Omit<ComponentPropsWithoutRef<T>, keyof P | "as" | "className" | "children">;

/* -------------------------------------------------------------------------- */

/** Page margins (20px mobile → 40px ≥768). Every section's content sits inside one. */
export function Container<T extends ElementType = "div">({ as, className, children, ...rest }: Poly<T>) {
  const Tag: ElementType = as ?? "div";
  return (
    <Tag className={cn("w-full px-margin", className)} {...rest}>
      {children}
    </Tag>
  );
}

/** A chapter. Adds the section gap above (and optionally below). */
export function Section<T extends ElementType = "section">({
  as,
  className,
  children,
  gap = "top",
  ...rest
}: Poly<T, { gap?: "top" | "both" | "none" }>) {
  const Tag: ElementType = as ?? "section";
  return (
    <Tag className={cn(gap !== "none" && "pt-section", gap === "both" && "pb-section", className)} {...rest}>
      {children}
    </Tag>
  );
}

/** The page grid: 4 columns below 768px, 12 from 768px, 20px gutter. */
export function Grid<T extends ElementType = "div">({ as, className, children, ...rest }: Poly<T>) {
  const Tag: ElementType = as ?? "div";
  return (
    <Tag className={cn("grid-page", className)} {...rest}>
      {children}
    </Tag>
  );
}

const SPAN = { 1: "col-span-1", 2: "col-span-2", 3: "col-span-3", 4: "col-span-4" } as const;
const START = { 1: "col-start-1", 2: "col-start-2", 3: "col-start-3", 4: "col-start-4" } as const;
const MD_SPAN = {
  1: "md:col-span-1",
  2: "md:col-span-2",
  3: "md:col-span-3",
  4: "md:col-span-4",
  5: "md:col-span-5",
  6: "md:col-span-6",
  7: "md:col-span-7",
  8: "md:col-span-8",
  9: "md:col-span-9",
  10: "md:col-span-10",
  11: "md:col-span-11",
  12: "md:col-span-12",
} as const;
const MD_START = {
  1: "md:col-start-1",
  2: "md:col-start-2",
  3: "md:col-start-3",
  4: "md:col-start-4",
  5: "md:col-start-5",
  6: "md:col-start-6",
  7: "md:col-start-7",
  8: "md:col-start-8",
  9: "md:col-start-9",
  10: "md:col-start-10",
  11: "md:col-start-11",
  12: "md:col-start-12",
} as const;

type ColProps = {
  /** Mobile span on the 4-col grid. Default 4 (full width). */
  span?: keyof typeof SPAN;
  /** Mobile start column (1–4). */
  start?: keyof typeof START;
  /** Desktop span on the 12-col grid. Default 12. */
  md?: keyof typeof MD_SPAN;
  /** Desktop start column (1–12). */
  mdStart?: keyof typeof MD_START;
};

/** A grid cell. `<Col md={6} mdStart={7}>` = full width on mobile, columns 7–12 on desktop. */
export function Col<T extends ElementType = "div">({ as, className, children, span = 4, start, md = 12, mdStart, ...rest }: Poly<T, ColProps>) {
  const Tag: ElementType = as ?? "div";
  return (
    <Tag
      className={cn("min-w-0", SPAN[span], start && START[start], MD_SPAN[md], mdStart && MD_START[mdStart], className)}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/* -------------------------------------------------------------------------- */

/** The 2px rule. `draw` makes it scale in from the left when it enters the viewport. */
export function Rule({ className, draw }: { className?: string; draw?: boolean }) {
  if (draw) return <RuleDraw className={className} />;
  return <div role="presentation" className={cn("h-0 w-full border-t-2", className)} />;
}

/** A surface. Dark surfaces are media blocks, not themed sections — use sparingly. */
export function Surface<T extends ElementType = "div">({
  as,
  tone = "ink",
  className,
  children,
  ...rest
}: Poly<T, { tone?: "ink" | "paper" | "lime" }>) {
  const Tag: ElementType = as ?? "div";
  return (
    <Tag className={cn(tone === "ink" ? "on-ink" : tone === "lime" ? "on-lime" : "on-paper", className)} {...rest}>
      {children}
    </Tag>
  );
}

/* -------------------------------------------------------------------------- */

/**
 * Page chrome for `app/preview/<name>/page.tsx` routes: paper page, header clearance, margins handled
 * by the section itself. Renders the `<main id="conteudo">` landmark the skip link targets.
 */
export function PreviewShell({
  title,
  children,
  bare,
  className,
}: {
  /** Shown as a tiny mono caption under the header area. */
  title?: string;
  children: ReactNode;
  /** No top padding and no caption — for full-bleed sections such as the hero. */
  bare?: boolean;
  className?: string;
}) {
  return (
    <main id="conteudo" className={cn("min-h-svh pb-section", !bare && "pt-header", className)}>
      {title && !bare ? (
        <p className="voice-mono text-soft px-margin pt-3" data-preview-title="">
          preview / {title}
        </p>
      ) : null}
      {children}
    </main>
  );
}
