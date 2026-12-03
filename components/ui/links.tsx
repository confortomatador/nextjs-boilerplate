import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Shuffle } from "@/components/motion/Shuffle";
import { Picto, type PictoName } from "./Picto";

type AnchorProps = Omit<ComponentPropsWithoutRef<"a">, "href"> & { href: string };

const isExternal = (href: string) => /^(https?:)?\/\//.test(href);

/**
 * The one anchor: hash / mailto / tel → `<a>`, internal paths → next/link, http(s) → new tab with
 * rel and a spoken "(abre em nova aba)".
 */
export function SmartLink({ href, children, ...rest }: AnchorProps) {
  if (isExternal(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
        {children}
        <span className="sr-only"> (abre em nova aba)</span>
      </a>
    );
  }
  if (href.startsWith("/") && !href.startsWith("/#")) {
    return (
      <Link href={href} {...rest}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} {...rest}>
      {children}
    </a>
  );
}

/** Wraps plain strings in the hover/focus shuffle; passes other nodes through. */
function label(children: ReactNode, shuffle: boolean) {
  return shuffle && typeof children === "string" ? <Shuffle>{children}</Shuffle> : children;
}

/* -------------------------------------------------------------------------- */

export type ArrowLinkProps = AnchorProps & {
  arrow?: Extract<PictoName, "arrow-right" | "arrow-up-right" | "arrow-down">;
  /** Small text between the label and the arrow (year, tag). */
  meta?: ReactNode;
  /** Also draw the closing rule under the row (use on the last link of a stack). */
  last?: boolean;
  shuffle?: boolean;
};

/** Ruled row link: 2px rule on top, label left, arrow far right. Hover: the arrow slides, the label shuffles. */
export function ArrowLink({ href, children, arrow, meta, last, shuffle = true, className, ...rest }: ArrowLinkProps) {
  const icon = arrow ?? (isExternal(href) ? "arrow-up-right" : "arrow-right");
  return (
    <SmartLink
      href={href}
      className={cn(
        "group/al voice-ui flex min-h-11 items-baseline justify-between gap-gutter border-t-2 py-[max(0.34em,9px)]",
        last && "border-b-2",
        className,
      )}
      {...rest}
    >
      <span className="min-w-0">{label(children, shuffle)}</span>
      <span className="flex shrink-0 items-baseline gap-[0.8em]">
        {meta ? <span className="text-soft">{meta}</span> : null}
        <Picto
          name={icon}
          className={cn(
            "h-[0.62em] transition-transform duration-500 ease-echo",
            icon === "arrow-down"
              ? "group-hover/al:translate-y-[0.18em] group-focus-visible/al:translate-y-[0.18em]"
              : icon === "arrow-up-right"
                ? "group-hover/al:-translate-y-[0.12em] group-hover/al:translate-x-[0.12em] group-focus-visible/al:-translate-y-[0.12em] group-focus-visible/al:translate-x-[0.12em]"
                : "group-hover/al:translate-x-[0.3em] group-focus-visible/al:translate-x-[0.3em]",
          )}
        />
      </span>
    </SmartLink>
  );
}

/* -------------------------------------------------------------------------- */

export type TextLinkProps = AnchorProps & {
  /** Persistent 2px underline (default). `false` = nav-style plain text that underlines on hover. */
  underline?: boolean;
  /** Give the link a 44px tall hit area (use for standalone links, not links inside a sentence). */
  block?: boolean;
  arrow?: PictoName;
  shuffle?: boolean;
};

/** Inline text link. Inherits size and colour from its context. Hover/focus: lime marker behind ink text + shuffle. */
export function TextLink({ href, children, underline = true, block, arrow, shuffle = true, className, ...rest }: TextLinkProps) {
  return (
    <SmartLink
      href={href}
      className={cn(
        "decoration-2 underline-offset-[0.2em] transition-colors duration-300",
        underline
          ? "underline hover:bg-lime hover:text-ink focus-visible:bg-lime focus-visible:text-ink"
          : "hover:underline focus-visible:underline",
        block && "inline-flex min-h-11 items-center",
        arrow && "inline-flex items-baseline gap-[0.35em]",
        className,
      )}
      {...rest}
    >
      {label(children, shuffle)}
      {arrow ? <Picto name={arrow} className="h-[0.62em]" /> : null}
    </SmartLink>
  );
}

/* -------------------------------------------------------------------------- */

type CtaBase = {
  children: ReactNode;
  /** Surface the CTA sits on. Default inherits the current text colour. */
  tone?: "onPaper" | "onInk";
  /** "ui" (~26px grotesk, default) or "display" (display serif, for the contact chapter). */
  size?: "ui" | "display";
  arrow?: PictoName | false;
  shuffle?: boolean;
  className?: string;
};
export type CtaProps =
  | (CtaBase & { href: string } & Omit<ComponentPropsWithoutRef<"a">, "href" | "children" | "className">)
  | (CtaBase & { href?: undefined } & Omit<ComponentPropsWithoutRef<"button">, "children" | "className">);

/**
 * The primary call to action. Not a button shape: a large text link with an arrow and a 2px underline
 * that fills lime (text turns ink) on hover/focus. Renders `<a>` with `href`, otherwise `<button>`.
 */
export function Cta({ children, tone, size = "ui", arrow = "arrow-right", shuffle = true, className, ...rest }: CtaProps) {
  const cls = cn(
    "group/cta relative isolate inline-flex min-h-11 items-center gap-[0.5em] border-b-2 pb-[0.06em] pt-[0.1em] text-left",
    "transition-colors duration-300 hover:text-ink focus-visible:text-ink disabled:opacity-50 aria-disabled:opacity-50",
    size === "display" ? "voice-display" : "voice-ui",
    tone === "onInk" && "text-paper [--focus:var(--color-lime)]",
    tone === "onPaper" && "text-ink [--focus:var(--color-ink)]",
    className,
  );
  const inner = (
    <>
      <span
        aria-hidden="true"
        className="absolute -inset-x-[0.3em] inset-y-0 -z-10 origin-bottom scale-y-0 bg-lime transition-transform duration-500 ease-echo group-hover/cta:scale-y-100 group-focus-visible/cta:scale-y-100"
      />
      <span>{label(children, shuffle)}</span>
      {arrow ? (
        <Picto
          name={arrow}
          className="h-[0.62em] transition-transform duration-500 ease-echo group-hover/cta:translate-x-[0.25em] group-focus-visible/cta:translate-x-[0.25em]"
        />
      ) : null}
    </>
  );
  if (typeof rest.href === "string") {
    const { href, ...a } = rest;
    return (
      <SmartLink href={href} className={cls} {...a}>
        {inner}
      </SmartLink>
    );
  }
  const { type = "button", ...b } = rest as ComponentPropsWithoutRef<"button">;
  return (
    <button type={type} className={cls} {...b}>
      {inner}
    </button>
  );
}
