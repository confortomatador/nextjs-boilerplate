"use client";
import { useId, useSyncExternalStore } from "react";
import { getFxPref, onFx, setFx, type FxMode } from "@/lib/fx";
import { cn } from "@/lib/cn";

const OPTIONS: { value: FxMode; label: string }[] = [
  { value: "auto", label: "Automático" },
  { value: "full", label: "Completo" },
  { value: "lite", label: "Leve" },
  { value: "static", label: "Estático" },
];

const subscribe = (cb: () => void) => onFx(() => cb());
const serverSnapshot = (): FxMode => "auto";

export type FxControlProps = {
  className?: string;
  /** Visible legend. Default "Efeitos visuais". */
  legend?: string;
};

/**
 * Visual-effects preference (html[data-fx]) as a native radio group styled as text.
 * The choice is stored by lib/fx.ts and applied immediately by every motion component.
 * The checked radio is the visitor's PREFERENCE ("Automático" stays checked under reduced motion,
 * where it resolves to static).
 */
export default function FxControl({ className, legend = "Efeitos visuais" }: FxControlProps) {
  const mode = useSyncExternalStore(subscribe, getFxPref, serverSnapshot);
  const name = useId();
  return (
    <fieldset className={cn("voice-ui m-0 min-w-0 border-0 p-0", className)} data-fx-control="">
      <legend className="text-soft p-0">{legend}</legend>
      <ul>
        {OPTIONS.map((o) => (
          <li key={o.value}>
            <label className="group/fx inline-flex min-h-11 cursor-pointer items-center gap-[0.45em] pointer-fine:min-h-0 pointer-fine:py-[0.03em]">
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={mode === o.value}
                onChange={() => setFx(o.value)}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className="size-[0.42em] shrink-0 border-2 border-current transition-colors duration-300 peer-checked:bg-lime"
              />
              <span className="decoration-2 underline-offset-[0.2em] group-hover/fx:underline peer-checked:underline peer-focus-visible:[outline:2px_solid_var(--focus)] peer-focus-visible:[outline-offset:3px]">
                {o.label}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}
