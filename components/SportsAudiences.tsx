"use client";

import { SPORTS_AUDIENCES } from "@/lib/content";
import Tabs from "./Tabs";

export default function SportsAudiences() {
  return (
    <Tabs
      className="sp-tabs"
      label="Para quem a Echo Sports joga"
      items={SPORTS_AUDIENCES}
      renderPanel={(a) => (
        <ul className="sp-list" role="list">
          {a.items.map((x, i) => (
            <li key={x}>
              <span className="px">0{i + 1}</span>
              {x}
            </li>
          ))}
        </ul>
      )}
    />
  );
}
