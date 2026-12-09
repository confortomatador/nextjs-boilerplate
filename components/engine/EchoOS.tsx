"use client";
/**
 * Echo OS — the six stages of a campaign as a visitor-controlled tab set (Radix Tabs).
 *
 * - The stage list is a ruled 6-cell strip (2 × 3 on mobile, 3 × 2 on tablets); arrow keys move between stages.
 * - It NEVER auto-advances: the stage only changes when the visitor picks one (tab, arrow key or the pager).
 * - Every panel is in the server HTML (`forceMount`); inactive ones are hidden.
 * - The console is demo material and always says so ("Demonstração · dados de exemplo"). It prints the
 *   stage's log line by line after a stage is chosen, or the first time the block scrolls into view.
 *   Static mode / no JS: all lines are simply there. Lines keep their space while hidden, so nothing jumps.
 *
 * Also exports `CreatorCta`, the chapter's primary CTA (needs click handlers, so it lives in this client file).
 */
import { useEffect, useRef, useState } from "react";
import { BRAND } from "@/lib/brand";
import { ECHO_OS_STAGES } from "@/lib/content";
import { setIntent } from "@/lib/intent";
import { track } from "@/lib/track";
import { cn } from "@/lib/cn";
import { Cta, MediaBlock, Picto, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui";
import { fxIsStatic, useIsStatic } from "@/components/motion";

type Stage = (typeof ECHO_OS_STAGES)[number];
type StageN = Stage["n"];

const TOTAL = String(ECHO_OS_STAGES.length).padStart(2, "0");
const STEP_MS = 420;

/** Primary CTA of the Creator Economy chapter: carries the "creator" audience into the contact form. */
export function CreatorCta() {
  return (
    <Cta
      href="#contato"
      onClick={() => {
        setIntent({ audience: "creator" });
        track("primary_cta_click", { location: "creator-economy", audience: "creator" });
      }}
    >
      {BRAND.primaryCta}
    </Cta>
  );
}

/** The demo console: a hard ink rectangle printing the sample log in Geist Mono. */
function Console({ stage, animate }: { stage: Stage; animate: boolean }) {
  const still = useIsStatic();
  const total = stage.log.length;
  // Hidden state is decided at mount, on the client only (`animate` is never true during SSR/hydration).
  const [start] = useState(() => (animate && !fxIsStatic() ? 0 : total));
  const [shown, setShown] = useState(start);

  useEffect(() => {
    if (start >= total) return;
    let i = start;
    const id = window.setInterval(() => {
      i += 1;
      setShown(i);
      if (i >= total) window.clearInterval(id);
    }, STEP_MS);
    return () => window.clearInterval(id);
  }, [start, total]);

  const visible = still ? total : shown;

  return (
    <MediaBlock aspect="none" className="flex flex-col md:min-h-[23rem]">
      <figure className="flex grow flex-col">
        <figcaption className="voice-mono flex items-center gap-[0.9em] border-b-2 px-5 py-4 md:px-6">
          <span aria-hidden="true" className="bg-lime size-[0.8em] shrink-0" />
          <span>
            Echo OS — Demonstração <span className="text-soft">· dados de exemplo</span>
          </span>
        </figcaption>
        <ol className="font-mono text-small grow px-5 py-5 md:px-6 md:py-6">
          {stage.log.map((line, i) => {
            const last = i === total - 1;
            return (
              <li
                key={line}
                className={cn(
                  "flex gap-[0.9em] py-[0.45em] transition-opacity duration-300",
                  i < visible ? "opacity-100" : "opacity-0",
                )}
              >
                <span aria-hidden="true" className="text-soft shrink-0 tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <Picto name={last ? "arrow-right" : "check"} className={cn("mt-[0.38em] h-[0.72em] shrink-0", last && "text-lime")} />
                <span className="min-w-0 break-words">{line}</span>
              </li>
            );
          })}
        </ol>
        <p className="voice-mono text-soft flex justify-between gap-4 px-5 pb-4 md:px-6" aria-hidden="true">
          <span>
            etapa {stage.n} / {TOTAL}
          </span>
          <span>{stage.name}</span>
        </p>
      </figure>
    </MediaBlock>
  );
}

const pagerBtn =
  "group/pg voice-ui inline-flex min-h-11 items-center gap-[0.5em] py-[max(0.34em,9px)] text-left disabled:text-soft disabled:cursor-default";

export default function EchoOS() {
  const root = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<{ value: StageN; run: number }>({ value: ECHO_OS_STAGES[0].n, run: 0 });
  const index = ECHO_OS_STAGES.findIndex((s) => s.n === state.value);
  const prev = ECHO_OS_STAGES[index - 1];
  const next = ECHO_OS_STAGES[index + 1];

  const select = (value: string) => setState((s) => (value === s.value ? s : { value: value as StageN, run: s.run + 1 }));

  // First time the block scrolls into view (only if it started below the fold): print the log once.
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        setState((s) => (s.run === 0 ? { ...s, run: 1 } : s));
      },
      { rootMargin: "0px 0px -20% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={root}>
      <Tabs value={state.value} onValueChange={select}>
        <TabsList aria-label="Etapas do Echo OS" className="grid grid-cols-2 gap-x-gutter border-b-2 data-[orientation=horizontal]:gap-x-gutter md:grid-cols-3 lg:grid-cols-6">
          {ECHO_OS_STAGES.map((s) => (
            <TabsTrigger
              key={s.n}
              value={s.n}
              data-testid="os-tab"
              className="w-full flex-row-reverse items-start justify-between border-t-2 pb-[0.9em] pt-[0.5em]"
            >
              <span className="voice-mono block pb-[0.5em]">{s.n}</span>
              <span className="block">{s.name}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        {ECHO_OS_STAGES.map((s, i) => {
          const active = i === index;
          return (
            <TabsContent key={s.n} value={s.n} forceMount data-testid="os-panel" className="pt-[1.4rem] md:pt-[2rem]">
              <div className="grid-page gap-y-8">
                <div className="col-span-4 flex flex-col justify-between gap-y-6 md:col-span-6 md:pr-[1.5rem]">
                  <h4 className="voice-display text-pretty">{s.title}</h4>
                  <p className="voice-ui max-w-[26em] text-pretty">{s.line}</p>
                </div>
                <div className="col-span-4 md:col-span-6 md:col-start-7">
                  <Console key={active ? state.run : "idle"} stage={s} animate={active && state.run > 0} />
                </div>
              </div>
            </TabsContent>
          );
        })}
      </Tabs>

      {/* Pager: the same choice as the strip above, within reach after reading a stage. Never automatic. */}
      <div className="mt-[1.6rem] flex items-baseline justify-between gap-gutter border-y-2 md:mt-[2.4rem]">
        <button type="button" className={pagerBtn} disabled={!prev} onClick={() => prev && select(prev.n)}>
          <Picto
            name="arrow-left"
            className="h-[0.62em] transition-transform duration-500 ease-echo group-enabled/pg:group-hover/pg:-translate-x-[0.25em]"
          />
          <span>
            <span className="sr-only">Etapa anterior: </span>
            {prev ? prev.name : "Início"}
          </span>
        </button>
        <p className="voice-ui text-soft hidden tabular-nums md:block" aria-hidden="true">
          {state.value} / {TOTAL}
        </p>
        <button type="button" className={cn(pagerBtn, "text-right")} disabled={!next} onClick={() => next && select(next.n)}>
          <span>
            <span className="sr-only">Próxima etapa: </span>
            {next ? next.name : "Fim"}
          </span>
          <Picto
            name="arrow-right"
            className="h-[0.62em] transition-transform duration-500 ease-echo group-enabled/pg:group-hover/pg:translate-x-[0.25em]"
          />
        </button>
      </div>
    </div>
  );
}
