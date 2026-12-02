"use client";

import { ECHO_OS_STAGES } from "@/lib/content";
import Tabs from "./Tabs";

/** Illustrative, visitor-controlled campaign workflow. Never auto-advances. */
export default function EchoOS() {
  return (
    <div className="os">
      <Tabs
        className="os-tabs"
        label="Etapas do fluxo Echo OS"
        items={ECHO_OS_STAGES}
        renderTab={(s, _i, active) => (
          <>
            <span className="px os-n">{s.n}</span>
            <span className="os-name">{s.name}</span>
            <span className={`os-dot ${active ? "on" : ""}`} aria-hidden="true" />
          </>
        )}
        renderPanel={(s, i) => (
          <div className="os-panel">
            <div className="os-track" aria-hidden="true">
              {ECHO_OS_STAGES.map((x, j) => (
                <span key={x.n} className={j < i ? "done" : j === i ? "now" : ""} />
              ))}
            </div>
            <p className="os-stage">
              Etapa {s.n} de 06 — <strong>{s.name}</strong>
            </p>
            <p className="os-line">{s.line}</p>
          </div>
        )}
      />
      <p className="fine os-note">
        Demonstração ilustrativa do fluxo de trabalho. Não representa uma plataforma disponível para clientes.
      </p>
    </div>
  );
}
