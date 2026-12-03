import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Reveal } from "@/components/motion/Reveal";

type TextTag = "div" | "p" | "span" | "h1" | "h2" | "h3" | "h4" | "li" | "blockquote" | "figcaption";

type TextProps = {
  as?: TextTag;
  children: ReactNode;
} & Omit<HTMLAttributes<HTMLElement>, "children" | "onLoad">;

function Text({ as: Tag = "p", base, className, children, ...rest }: TextProps & { base: string }) {
  return (
    <Tag className={cn(base, className)} {...rest}>
      {children}
    </Tag>
  );
}

export type DisplayProps = TextProps & {
  /** "display" (statements, section headings) or "mega" (feature rows, footer signature). */
  size?: "display" | "mega";
  /** Line-by-line mask reveal when it enters the viewport. Do NOT set on the hero H1. */
  reveal?: boolean;
  /** Reveal delay in seconds. */
  delay?: number;
};

/**
 * Display-serif text block. May contain inline `<Picto>` / `<PictoBox>` (1–3 per statement).
 * Sentence case, weight 400, never bold, never uppercase. Use `<em>` for the italic.
 */
export function Display({ as = "p", size = "display", reveal, delay, className, children, ...rest }: DisplayProps) {
  const cls = cn(size === "mega" ? "voice-mega" : "voice-display", "text-pretty", className);
  if (reveal) {
    return (
      <Reveal as={as} className={cls} delay={delay} {...rest}>
        {children}
      </Reveal>
    );
  }
  const Tag = as;
  return (
    <Tag className={cls} {...rest}>
      {children}
    </Tag>
  );
}

/** Grotesk at UI size (~26px desktop): ledes, labels, list items. */
export function Lede(props: TextProps) {
  return <Text base="voice-ui text-pretty" {...props} />;
}

/** Paragraph text. Keeps a readable measure by default (override with `max-w-none`). */
export function Body(props: TextProps) {
  return <Text base="text-body max-w-[40em] text-pretty" {...props} />;
}

/** Small print / captions. Uses the surface-aware soft colour (AA on paper and on ink). */
export function Small(props: TextProps) {
  return <Text base="text-small text-soft" {...props} />;
}

/** Section label in the UI voice ("Projetos em destaque"), usually sitting on a rule. */
export function Label({ as = "p", ...props }: TextProps) {
  return <Text as={as} base="voice-ui" {...props} />;
}

/** Tiny technical label in mono caps (console, coordinates, indices). */
export function Mono({ as = "span", ...props }: TextProps) {
  return <Text as={as} base="voice-mono" {...props} />;
}

export type CountHeadingProps = {
  as?: "h2" | "h3" | "h4" | "p";
  children: ReactNode;
  /** Rendered as "(n)" at the far right, same size as the heading. */
  count?: number | string;
  /** Spoken version of the count, e.g. "10 projetos". */
  countLabel?: string;
  id?: string;
  className?: string;
};

/** Counted heading: display heading on the left, "(13)" on the right. */
export function CountHeading({ as: Tag = "h2", children, count, countLabel, id, className }: CountHeadingProps) {
  return (
    <div className={cn("voice-display flex items-baseline justify-between gap-gutter", className)}>
      <Tag id={id} className="min-w-0">
        {children}
      </Tag>
      {count !== undefined ? (
        <span className="shrink-0 tabular-nums">
          <span aria-hidden={countLabel ? true : undefined}>({count})</span>
          {countLabel ? <span className="sr-only">{countLabel}</span> : null}
        </span>
      ) : null}
    </div>
  );
}
