"use client";

import { MEASUREMENT } from "@/lib/content";
import Tabs from "./Tabs";

export default function Measurement() {
  return (
    <Tabs
      className="mx-tabs"
      label="Objetivos de campanha"
      items={MEASUREMENT}
      renderPanel={(m) => (
        <div className="mx-panel">
          <p className="mx-q">{m.question}</p>
          <p className="eyebrow">Indicadores que costumam orientar a leitura</p>
          <ul className="mx-list">
            {m.indicators.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      )}
    />
  );
}
