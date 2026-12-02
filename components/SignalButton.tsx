"use client";

/** Keyboard/touch-accessible way to emit a signal from the hero's voice. */
export default function SignalButton() {
  return (
    <button type="button" className="sig-btn" onClick={() => window.dispatchEvent(new CustomEvent("echo:signal", { detail: { source: "button" } }))}>
      <span className="sig-dot" aria-hidden="true" />
      Emitir um sinal
    </button>
  );
}
