"use client";

import { useEffect, useState } from "react";
import { AUTOMATIONS, ECHO_OS_STAGES } from "@/lib/content";
import Tabs from "./Tabs";

/** Prints the sample log line by line. Static (all lines) in reduced-motion mode. */
function Console({ lines, stage }: { lines: readonly string[]; stage: string }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const still = document.documentElement.dataset.fx === "static";
    let i = 0;
    const id = window.setInterval(() => {
      i = still ? lines.length : i + 1;
      setShown(i);
      if (i >= lines.length) window.clearInterval(id);
    }, still ? 0 : 420);
    return () => window.clearInterval(id);
  }, [lines, stage]);
  return (
    <div className="os-console" aria-label="Registro da demonstração">
      <p className="os-console-h">
        <span className="os-console-dot" aria-hidden="true" />
        Echo OS <span>Demonstração · dados de exemplo</span>
      </p>
      <ol className="os-log">
        {lines.map((l, i) => (
          <li key={l} className={i < shown ? "on" : ""}>
            <span className="os-log-k" aria-hidden="true">{i === lines.length - 1 ? "→" : "✓"}</span>
            {l}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Visitor-controlled campaign workflow. Never auto-advances between stages. */
export default function EchoOS() {
  return (
    <div className="os">
      <Tabs
        className="os-tabs"
        label="Etapas do Echo OS"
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
            <div className="os-copy">
              <div className="os-track" aria-hidden="true">
                {ECHO_OS_STAGES.map((x, j) => (
                  <span key={x.n} className={j < i ? "done" : j === i ? "now" : ""} />
                ))}
              </div>
              <h4 className="os-line">{s.title}</h4>
              <p className="os-desc">{s.line}</p>
            </div>
            <Console lines={s.log} stage={s.n} />
          </div>
        )}
      />
      <div className="auto">
        <h4 className="auto-t">Automação para a operação da sua marca</h4>
        <ul className="auto-grid" role="list">
          {AUTOMATIONS.map((a) => (
            <li key={a.name}>
              <strong>{a.name}</strong>
              <span>{a.line}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
