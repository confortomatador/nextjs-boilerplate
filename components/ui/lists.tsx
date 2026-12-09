import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Shuffle } from "@/components/motion/Shuffle";
import { Picto, type PictoName } from "./Picto";
import { SmartLink } from "./links";

/* ------------------------------ Index rows -------------------------------- */

/** Stack of index rows. Draws the closing rule under the last row. */
export function IndexList({ className, children, ...rest }: ComponentPropsWithoutRef<"div">) {
  return (
    <div className={cn("border-b-2", className)} {...rest}>
      {children}
    </div>
  );
}

export type IndexRowProps = {
  /** Left half: the row's label, UI voice. */
  label: ReactNode;
  /** Heading level for the label. Default "h3". Use "p" when it is not a heading. */
  labelAs?: "h2" | "h3" | "h4" | "p";
  /** Extra content under the label (small print, a picto…). */
  aside?: ReactNode;
  /** `<IndexItem>`s. */
  children: ReactNode;
  className?: string;
  id?: string;
};

/**
 * Index row: 2px rule on top, label in the left half (cols 1–6), items in the right half (cols 7–12),
 * every item its own ruled row. Mobile: label above, items indented one column.
 */
export function IndexRow({ label, labelAs: Tag = "h3", aside, children, className, id }: IndexRowProps) {
  return (
    <div id={id} className={cn("grid-page border-t-2", className)}>
      <div className="col-span-4 py-[max(0.34em,9px)] md:col-span-5">
        <Tag className="voice-ui">{label}</Tag>
        {aside ? <div className="text-small text-soft mt-2 max-w-[32em]">{aside}</div> : null}
      </div>
      <ul className="voice-ui col-span-3 col-start-2 pb-[1.4em] pt-[0.6em] md:col-span-6 md:col-start-7 md:py-0">{children}</ul>
    </div>
  );
}

export type IndexItemProps = {
  children: ReactNode;
  href?: string;
  /** Right-aligned secondary text (year, count, tag). */
  meta?: ReactNode;
  arrow?: PictoName;
  className?: string;
} & Omit<ComponentPropsWithoutRef<"li">, "children" | "className">;

/** One ruled item inside an `<IndexRow>`. With `href` the whole row is a link that shuffles on hover. */
export function IndexItem({ children, href, meta, arrow, className, ...rest }: IndexItemProps) {
  const row = "flex min-h-11 items-baseline justify-between gap-gutter py-[max(0.34em,9px)]";
  const inner = (
    <>
      <span className="min-w-0">{href && typeof children === "string" ? <Shuffle>{children}</Shuffle> : children}</span>
      {meta || arrow ? (
        <span className="flex shrink-0 items-baseline gap-[0.6em]">
          {meta ? <span className="text-soft">{meta}</span> : null}
          {arrow ? <Picto name={arrow} className="h-[0.62em]" /> : null}
        </span>
      ) : null}
    </>
  );
  return (
    <li className={cn("border-t-2 first:border-t-0", className)} {...rest}>
      {href ? (
        <SmartLink href={href} className={row}>
          {inner}
        </SmartLink>
      ) : (
        <div className={row}>{inner}</div>
      )}
    </li>
  );
}

/* ----------------------------- Feature rows ------------------------------- */

/** Stack of feature rows (`<ul>`), closing rule included. */
export function FeatureList({ className, children, ...rest }: ComponentPropsWithoutRef<"ul">) {
  return (
    <ul className={cn("border-b-2", className)} {...rest}>
      {children}
    </ul>
  );
}

export type FeatureRowProps = {
  children: ReactNode;
  href?: string;
  /** Superscript after the name (a `<Picto sup>`, `<PictoBox sup>` or short text). */
  sup?: ReactNode;
  /** Key of the `<CursorPreview>` preview to show while hovered. */
  preview?: string | number;
  /** Classes for the inner link / block (e.g. to change alignment). */
  innerClassName?: string;
  className?: string;
} & Omit<ComponentPropsWithoutRef<"li">, "children" | "className">;

/**
 * Feature row: one giant centred display-serif name between 2px rules. Wraps on mobile.
 * Hover/focus swaps to the italic cut.
 */
export function FeatureRow({ children, href, sup, preview, innerClassName, className, ...rest }: FeatureRowProps) {
  const cls = cn(
    "voice-mega block px-[0.1em] pb-[0.14em] pt-[0.08em] text-center text-balance",
    href && "hover:italic focus-visible:italic focus-visible:-outline-offset-4",
    innerClassName,
  );
  const inner = (
    <>
      {children}
      {sup ? <span className="ml-[0.06em] not-italic">{sup}</span> : null}
    </>
  );
  return (
    <li className={cn("border-t-2", className)} data-preview={preview} {...rest}>
      {href ? (
        <SmartLink href={href} className={cls}>
          {inner}
        </SmartLink>
      ) : (
        <div className={cls}>{inner}</div>
      )}
    </li>
  );
}
