import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Depixelate } from "@/components/motion/Depixelate";

const ASPECT = {
  portrait: "aspect-[4/5]",
  landscape: "aspect-[3/2]",
  wide: "aspect-[16/9]",
  square: "aspect-square",
  /** Full-bleed hero media. */
  screen: "h-svh min-h-[520px]",
  none: "",
} as const;

export type MediaBlockProps = {
  aspect?: keyof typeof ASPECT;
  /** Reveal from coarse blocks when entering the viewport. "blocks" forces the cover-dissolve mode. */
  depixelate?: boolean | "blocks";
  children?: ReactNode;
  className?: string;
} & Omit<ComponentPropsWithoutRef<"div">, "children" | "className" | "onLoad" | "color">;

/**
 * Media is a hard rectangle: ink background, no radius, no border, clipped. It is an `on-ink` surface,
 * so text, soft text and focus rings inside it are already inverted. Direct `canvas`, `img`, `video`
 * and `svg` children fill the block (object-fit: cover).
 */
export function MediaBlock({ aspect = "portrait", depixelate, children, className, ...rest }: MediaBlockProps) {
  const cls = cn(
    "on-ink relative isolate w-full overflow-hidden",
    "[&>canvas]:absolute [&>canvas]:inset-0 [&>canvas]:size-full [&>img]:absolute [&>img]:inset-0 [&>img]:size-full [&>img]:object-cover",
    "[&>video]:absolute [&>video]:inset-0 [&>video]:size-full [&>video]:object-cover [&>svg]:absolute [&>svg]:inset-0 [&>svg]:size-full",
    ASPECT[aspect],
    className,
  );
  if (depixelate) {
    return (
      <Depixelate mode={depixelate === "blocks" ? "blocks" : "auto"} className={cls} {...rest}>
        {children}
      </Depixelate>
    );
  }
  return (
    <div className={cls} {...rest}>
      {children}
    </div>
  );
}
