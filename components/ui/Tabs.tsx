"use client";
import * as T from "@radix-ui/react-tabs";
import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/cn";

/** Radix Tabs root. `orientation="vertical"` turns the list into ruled rows. */
export function Tabs({ className, ...props }: ComponentPropsWithoutRef<typeof T.Root>) {
  return <T.Root className={cn("min-w-0", className)} {...props} />;
}

/** Tab list: one line of UI-voice labels sitting on a 2px rule (horizontal) or ruled rows (vertical). */
export function TabsList({ className, ...props }: ComponentPropsWithoutRef<typeof T.List>) {
  return (
    <T.List
      className={cn(
        "flex data-[orientation=horizontal]:flex-wrap data-[orientation=horizontal]:gap-x-[1.4em] data-[orientation=horizontal]:border-b-2",
        "data-[orientation=vertical]:flex-col data-[orientation=vertical]:border-b-2",
        className,
      )}
      {...props}
    />
  );
}

/** Tab trigger: soft when idle, full colour + lime square marker when active. */
export function TabsTrigger({ className, children, ...props }: ComponentPropsWithoutRef<typeof T.Trigger>) {
  return (
    <T.Trigger
      className={cn(
        "group/tab voice-ui text-soft inline-flex min-h-11 items-center gap-[0.45em] py-[max(0.3em,8px)] text-left transition-colors duration-300",
        "hover:text-inherit data-[state=active]:text-inherit",
        "data-[orientation=vertical]:w-full data-[orientation=vertical]:justify-between data-[orientation=vertical]:border-t-2",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className="size-[0.5em] shrink-0 border-2 border-current transition-colors duration-300 group-data-[orientation=vertical]/tab:order-last group-data-[state=active]/tab:bg-lime"
      />
      <span className="min-w-0">{children}</span>
    </T.Trigger>
  );
}

/** Tab panel. Pass `forceMount` to keep inactive panels in the DOM (they get `hidden`). */
export function TabsContent({ className, ...props }: ComponentPropsWithoutRef<typeof T.Content>) {
  return <T.Content className={cn("pt-[1.6em] data-[state=inactive]:hidden", className)} {...props} />;
}
