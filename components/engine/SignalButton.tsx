"use client";

import { Picto } from "@/components/ui";
import { Shuffle } from "@/components/motion";
import { cn } from "@/lib/cn";

/**
 * Keyboard/touch-accessible way to emit a signal from the hero's voice: a ruled row, label left,
 * the brand pixel cross far right (it turns on hover/focus). Talks to the Resonance Engine
 * through the "echo:signal" window event.
 */
export default function SignalButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      data-testid="signal-button"
      className={cn(
        "group/sig voice-ui flex min-h-11 w-full cursor-pointer items-baseline justify-between gap-gutter border-y-2 py-[max(0.34em,9px)] text-left",
        "transition-colors duration-300 hover:text-lime focus-visible:text-lime",
        className,
      )}
      onClick={() => window.dispatchEvent(new CustomEvent("echo:signal", { detail: { source: "button" } }))}
    >
      <Shuffle>Emitir um sinal</Shuffle>
      <Picto
        name="pixel-cross"
        className="h-[0.62em] transition-transform duration-500 ease-echo group-hover/sig:rotate-90 group-focus-visible/sig:rotate-90 group-active/sig:scale-125"
      />
    </button>
  );
}
