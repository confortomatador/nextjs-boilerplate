"use client";

import { useEffect, useRef, useState } from "react";
import { Picto } from "@/components/ui";
import { Shuffle } from "@/components/motion";
import { cn } from "@/lib/cn";

/**
 * Keyboard/touch-accessible way to emit a signal from the hero's voice: a ruled row, label left,
 * the brand pixel cross far right (it turns on hover/focus). Talks to the Resonance Engine
 * through the "echo:signal" window event. The canvas and the counters are decorative for assistive
 * tech, so each press is confirmed through a visually hidden status region.
 */
export default function SignalButton({ className }: { className?: string }) {
  const [said, setSaid] = useState("");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const emit = () => {
    window.dispatchEvent(new CustomEvent("echo:signal", { detail: { source: "button" } }));
    setSaid("Sinal emitido.");
    window.clearTimeout(timer.current);
    // Cleared so that the next press is announced again.
    timer.current = window.setTimeout(() => setSaid(""), 2000);
  };

  return (
    <>
    <button
      type="button"
      data-testid="signal-button"
      className={cn(
        "group/sig voice-ui flex min-h-11 w-full cursor-pointer items-baseline justify-between gap-gutter border-y-2 py-[max(0.34em,9px)] text-left",
        "transition-colors duration-300 hover:text-lime focus-visible:text-lime",
        className,
      )}
      onClick={emit}
    >
      <Shuffle>Emitir um sinal</Shuffle>
      <Picto
        name="pixel-cross"
        className="h-[0.62em] transition-transform duration-500 ease-echo group-hover/sig:rotate-90 group-focus-visible/sig:rotate-90 group-active/sig:scale-125"
      />
    </button>
    <span role="status" className="sr-only">
      {said}
    </span>
    </>
  );
}
