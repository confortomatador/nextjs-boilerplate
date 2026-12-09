/**
 * Measurement — "every report answers a business question", as a ruled table.
 *
 * All four objectives are shown at once (no tabs: nothing to operate, everything in the HTML).
 * Each objective is a row group: its name and its question (display serif) in the left half,
 * its four indicators as ruled rows in the right half. Server Component.
 */
import { MEASUREMENT } from "@/lib/content";
import { FadeUp } from "@/components/motion";

export default function Measurement() {
  return (
    <div>
      <div className="grid-page pb-[0.6rem]">
        <p className="text-small text-soft col-span-3 col-start-2 md:col-span-6 md:col-start-7">Indicadores que costumam orientar a leitura</p>
      </div>
      <FadeUp stagger={0.08} className="border-b-2">
        {MEASUREMENT.map((m, i) => (
          <section key={m.id} aria-labelledby={`mx-${m.id}`} className="grid-page border-t-2">
            <div className="col-span-4 pb-[1.6rem] pt-[0.6rem] md:col-span-6 md:pb-[2.6rem]">
              <h4 id={`mx-${m.id}`} className="voice-ui flex items-baseline gap-[0.7em]">
                <span className="text-soft tabular-nums" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {m.name}
              </h4>
              <p className="voice-display mt-[0.3em] text-pretty">{m.question}</p>
            </div>
            <ul className="voice-ui col-span-3 col-start-2 pb-[1.6rem] md:col-span-6 md:col-start-7 md:pb-0">
              {m.indicators.map((x) => (
                <li key={x} className="flex min-h-11 items-baseline border-t-2 py-[max(0.34em,9px)] md:first:border-t-0">
                  {x}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </FadeUp>
    </div>
  );
}
