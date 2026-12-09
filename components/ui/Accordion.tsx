"use client";
import * as A from "@radix-ui/react-accordion";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Picto } from "./Picto";

export type AccordionProps = ComponentPropsWithoutRef<typeof A.Root>;

/**
 * Radix Accordion as ruled rows. Pass Radix Root props: `type="single" collapsible` (FAQ) or
 * `type="multiple"`. Content is in the DOM only while open (Radix default) — use `forceMount` on
 * the item when the text must be indexable/readable without JS.
 */
export function Accordion({ className, ...props }: AccordionProps) {
  return <A.Root className={cn("border-b-2", className)} {...props} />;
}

export type AccordionItemProps = {
  value: string;
  /** Trigger label (UI voice). */
  title: ReactNode;
  /** Right-aligned secondary text before the plus. */
  meta?: ReactNode;
  /** Heading level wrapping the trigger. */
  headingAs?: "h2" | "h3" | "h4";
  children: ReactNode;
  /** Classes for the content wrapper (default: body text, readable measure). */
  contentClassName?: string;
  /** Keep the panel in the DOM while closed (hidden) so the text exists in the server HTML. */
  forceMount?: boolean;
  disabled?: boolean;
  className?: string;
  "data-testid"?: string;
};

export function AccordionItem({
  value,
  title,
  meta,
  headingAs: Heading = "h3",
  children,
  contentClassName,
  forceMount,
  disabled,
  className,
  ...rest
}: AccordionItemProps) {
  return (
    <A.Item value={value} disabled={disabled} className={cn("border-t-2", className)} {...rest}>
      <A.Header asChild>
        <Heading>
          <A.Trigger className="group/acc voice-ui flex min-h-11 w-full items-baseline justify-between gap-gutter py-[max(0.34em,9px)] text-left">
            <span className="min-w-0">{title}</span>
            <span className="flex shrink-0 items-baseline gap-[0.8em]">
              {meta ? <span className="text-soft">{meta}</span> : null}
              <Picto
                name="plus"
                className="h-[0.62em] transition-transform duration-500 ease-echo group-data-[state=open]/acc:rotate-45"
              />
            </span>
          </A.Trigger>
        </Heading>
      </A.Header>
      <A.Content
        forceMount={forceMount || undefined}
        className={cn(
          "overflow-hidden data-[state=open]:animate-accordion-down",
          // Radix never sets `hidden` on a force-mounted panel, so closed ones are hidden here (no exit animation).
          forceMount ? "data-[state=closed]:hidden" : "data-[state=closed]:animate-accordion-up",
        )}
      >
        <div className={cn("text-body max-w-[40em] pb-[2em] pt-[0.4em]", contentClassName)}>{children}</div>
      </A.Content>
    </A.Item>
  );
}
