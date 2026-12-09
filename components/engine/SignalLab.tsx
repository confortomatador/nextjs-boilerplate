"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ComponentPropsWithoutRef, type FormEvent, type ReactNode } from "react";
import { hashString, rng } from "@/lib/seed";
import { track } from "@/lib/track";
import { cn } from "@/lib/cn";
import { Cta, FieldError, FieldGroup, Input, MediaBlock, Picto, Small, type PictoName } from "@/components/ui";
import { Shuffle, fxIsStatic, useFx } from "@/components/motion";

/**
 * ECHO SIGNAL LAB — a creative visual experiment.
 * A seed (brand name) is hashed into a deterministic set of parameters and drawn as a resonance
 * composition: monoline segmented rings, pixel-cross nodes and a halftone interference field,
 * lime + paper on ink. Same seed + variation ⇒ same artwork. Nothing typed leaves the browser;
 * shared links carry only the numeric hash, never the text.
 */

interface Params {
  seed: number;
  freq: number;
  sym: number;
  density: number;
  rhythm: number;
  spiral: number;
}

function paramsFrom(seed: number): Params {
  const r = rng(seed);
  return {
    seed,
    freq: 4 + Math.floor(r() * 9),
    sym: 3 + Math.floor(r() * 7),
    density: 6 + Math.floor(r() * 14),
    rhythm: 0.25 + r() * 0.6,
    spiral: (r() - 0.5) * 1.4,
  };
}

const code = (seed: number) => seed.toString(36).toUpperCase().slice(-6);
const nodes = (p: Params) => p.density * p.sym;

/* --------------------------------- artwork -------------------------------- */

/** Logical drawing space; the backing store is SCALE× that so the stage stays sharp on 2× screens. */
const SIZE = 1080;
const SCALE = 1.5;
const INK = "#0A0A0A";
const paper = (a: number) => `rgba(245,245,234,${a})`;
const lime = (a: number) => `rgba(196,232,91,${a})`;

const CX = SIZE / 2;
const CY = 526;
const R = 404;
const PAD = 50;

type Fonts = { sans: string; mono: string };

function pixelCross(c: CanvasRenderingContext2D, x: number, y: number, u: number) {
  c.fillRect(x - u / 2, y - u * 1.5, u, u * 3);
  c.fillRect(x - u * 1.5, y - u / 2, u * 3, u);
}

function header(c: CanvasRenderingContext2D, f: Fonts, right: string, color: string) {
  c.font = `400 21px ${f.mono}`;
  c.textBaseline = "alphabetic";
  c.textAlign = "left";
  c.fillStyle = color;
  c.fillText("ECHO SIGNAL LAB", PAD, 68);
  if (right) {
    c.textAlign = "right";
    c.fillStyle = paper(0.72);
    c.fillText(right, SIZE - PAD, 68);
    c.textAlign = "left";
  }
}

/** The quiet composition shown before any signal exists. */
function drawIdle(c: CanvasRenderingContext2D, f: Fonts) {
  c.fillStyle = INK;
  c.fillRect(0, 0, SIZE, SIZE);
  c.lineWidth = 2;
  for (let i = 1; i <= 6; i++) {
    const rad = (i / 6) * R;
    const seg = (2 * Math.PI * rad) / (6 * (i + 1));
    c.setLineDash([seg * 0.5, seg * 0.5]);
    c.strokeStyle = paper(i === 6 ? 0.34 : 0.18);
    c.beginPath();
    c.arc(CX, CY, rad, 0, Math.PI * 2);
    c.stroke();
  }
  c.setLineDash([]);
  c.fillStyle = paper(0.6);
  pixelCross(c, CX, CY, 10);
  header(c, f, "", paper(0.6));
  c.fillStyle = paper(0.34);
  c.fillRect(PAD, 968, SIZE - PAD * 2, 2);
}

function fit(c: CanvasRenderingContext2D, text: string, max: number) {
  if (c.measureText(text).width <= max) return text;
  let s = text;
  while (s.length > 1 && c.measureText(`${s}…`).width > max) s = s.slice(0, -1);
  return `${s.trimEnd()}…`;
}

function drawSignal(c: CanvasRenderingContext2D, p: Params, label: string, t: number, f: Fonts) {
  const r = rng(p.seed ^ 0x9e3779b9);
  c.fillStyle = INK;
  c.fillRect(0, 0, SIZE, SIZE);

  // Halftone interference field: pixel dots whose size follows two crossing waves.
  const step = 16;
  for (let y = CY - R + step / 2; y < CY + R; y += step) {
    for (let x = CX - R + step / 2; x < CX + R; x += step) {
      const dx = x - CX;
      const dy = y - CY;
      const d = Math.hypot(dx, dy);
      if (d > R) continue;
      const a = Math.atan2(dy, dx);
      const v = Math.sin(d * p.freq * 0.012 - t + Math.cos(a * p.sym + d * 0.004 * p.spiral) * 1.8);
      const s = Math.max(0, v) * 11 * (1 - (d / R) * 0.7);
      if (s < 1.2) continue;
      c.fillStyle = v > 0.9 ? lime(0.95) : paper(0.34);
      c.fillRect(x - s / 2, y - s / 2, s, s);
    }
  }

  // Monoline segmented rings — the frequency. One weight; every third ring is lime.
  c.lineWidth = 2;
  c.lineCap = "butt";
  for (let i = 1; i <= p.freq; i++) {
    const rad = (i / p.freq) * R;
    const seg = (2 * Math.PI * rad) / (p.sym * (i + 1));
    c.setLineDash([seg * (1 - p.rhythm * 0.6), seg * p.rhythm * 0.6]);
    c.lineDashOffset = t * 20 * (i % 2 ? 1 : -1);
    c.strokeStyle = i % 3 === 0 ? lime(1) : paper(i === p.freq ? 0.9 : 0.5);
    c.beginPath();
    c.arc(CX, CY, rad, 0, Math.PI * 2);
    c.stroke();
  }
  c.setLineDash([]);
  c.lineDashOffset = 0;

  // Dial ticks outside the last ring — one long lime tick per axis of symmetry.
  const ticks = p.sym * 8;
  for (let i = 0; i < ticks; i++) {
    const a = (i / ticks) * Math.PI * 2 - Math.PI / 2;
    const major = i % 8 === 0;
    const r0 = R + 12;
    const r1 = R + (major ? 30 : 20);
    c.strokeStyle = major ? lime(1) : paper(0.42);
    c.beginPath();
    c.moveTo(CX + Math.cos(a) * r0, CY + Math.sin(a) * r0);
    c.lineTo(CX + Math.cos(a) * r1, CY + Math.sin(a) * r1);
    c.stroke();
  }

  // Symmetric node network — distinct signals coexisting.
  const wedge: { a: number; d: number }[] = [];
  for (let i = 0; i < p.density; i++) wedge.push({ a: r() * ((Math.PI * 2) / p.sym), d: 0.1 + r() * 0.25 });
  const groups: { x: number; y: number }[][] = [];
  for (let k = 0; k < p.sym; k++) {
    const off = (k * Math.PI * 2) / p.sym + t * 0.05;
    groups.push(
      wedge.map((w) => {
        const a = w.a + off + w.d * p.spiral;
        return { x: CX + Math.cos(a) * w.d * SIZE, y: CY + Math.sin(a) * w.d * SIZE };
      }),
    );
  }
  // One closed monoline through every node, in angular order: a star polygon with the signal's symmetry.
  const loop = groups.flat().sort((m, n) => Math.atan2(m.y - CY, m.x - CX) - Math.atan2(n.y - CY, n.x - CX));
  c.strokeStyle = paper(0.7);
  c.lineWidth = 1.5;
  c.lineJoin = "miter";
  c.beginPath();
  loop.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)));
  c.closePath();
  c.stroke();
  for (const g of groups) {
    for (const q of g) {
      c.fillStyle = INK;
      c.fillRect(q.x - 10, q.y - 10, 20, 20);
      c.fillStyle = lime(1);
      pixelCross(c, q.x, q.y, 5);
    }
  }

  // The voice at the centre.
  c.fillStyle = INK;
  c.fillRect(CX - 34, CY - 34, 68, 68);
  c.fillStyle = lime(1);
  pixelCross(c, CX, CY, 16);

  // Typographic signature, set with the site fonts.
  header(c, f, `F${p.freq} · S${p.sym} · N${nodes(p)} · R${Math.round(p.rhythm * 100)}`, lime(1));
  c.fillStyle = paper(1);
  c.fillRect(PAD, 968, SIZE - PAD * 2, 2);
  c.font = `400 38px ${f.sans}`;
  const sig = `SINAL #${code(p.seed)}`;
  c.fillText(sig, PAD, 1026);
  if (label) {
    const max = SIZE - PAD * 2 - c.measureText(sig).width - 60;
    c.textAlign = "right";
    c.fillText(fit(c, label, max), SIZE - PAD, 1026);
    c.textAlign = "left";
  }
}

/** Coarse-to-sharp steps for the reveal of a new composition (cells per side). */
const REVEAL_STEPS = [9, 18, 36, 72, 144];
const REVEAL_MS = 85;

/* ---------------------------------- UI ------------------------------------ */

type ActionProps = { children: string; arrow?: PictoName; last?: boolean } & Omit<ComponentPropsWithoutRef<"button">, "children">;

/** Ruled text button with the exact look of the kit's ArrowLink (which only renders anchors). */
function Action({ children, arrow = "arrow-right", last, className, ...rest }: ActionProps) {
  return (
    <button
      type="button"
      className={cn(
        "group/al voice-ui flex min-h-11 w-full items-baseline justify-between gap-gutter border-t-2 py-[max(0.34em,9px)] text-left",
        last && "border-b-2",
        className,
      )}
      {...rest}
    >
      <span className="min-w-0">
        {/* keyed: Shuffle rewrites its own text node, so a changed label needs a fresh span */}
        <Shuffle key={children}>{children}</Shuffle>
      </span>
      <Picto
        name={arrow}
        className={cn(
          "h-[0.62em] shrink-0 transition-transform duration-500 ease-echo",
          arrow === "arrow-down"
            ? "group-hover/al:translate-y-[0.18em] group-focus-visible/al:translate-y-[0.18em]"
            : arrow === "arrow-up-right"
              ? "group-hover/al:-translate-y-[0.12em] group-hover/al:translate-x-[0.12em] group-focus-visible/al:-translate-y-[0.12em] group-focus-visible/al:translate-x-[0.12em]"
              : "group-hover/al:translate-x-[0.3em] group-focus-visible/al:translate-x-[0.3em]",
        )}
      />
    </button>
  );
}

const EMPTY_ERROR = "Digite o nome da sua marca, uma palavra ou uma ideia.";
const HASH_RE = /^#sinal-([0-9a-z]{1,11})$/i;

function seedFromHash(): number | null {
  const m = location.hash.match(HASH_RE);
  if (!m) return null;
  const seed = parseInt(m[1], 36);
  return Number.isSafeInteger(seed) && seed >= 0 ? seed : null;
}

export type SignalLabProps = {
  /** Server-rendered lede shown above the form. */
  intro?: ReactNode;
  /** Server-rendered privacy note shown under the form. */
  privacy?: ReactNode;
  /** Server-rendered disclaimer shown under the actions. */
  disclaimer?: ReactNode;
};

/** Below this width the full placeholder does not fit the field at the UI type size (it is cut at 320–360px). */
const NARROW = "(max-width: 399.98px)";
function subscribeNarrow(cb: () => void) {
  const mq = window.matchMedia(NARROW);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export default function SignalLab({ intro, privacy, disclaimer }: SignalLabProps) {
  // A placeholder cannot be swapped in CSS. The server renders the long one; it has no effect on layout.
  const narrow = useSyncExternalStore(
    subscribeNarrow,
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
  const canvas = useRef<HTMLCanvasElement>(null);
  const fonts = useRef<Fonts>({ sans: "sans-serif", mono: "monospace" });
  const time = useRef(0);
  const reveal = useRef(false);

  const [name, setName] = useState("");
  const [label, setLabel] = useState("");
  const [p, setP] = useState<Params | null>(null);
  const [variation, setVariation] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const fx = useFx();
  const isStatic = fx === "static";
  const running = animating && !isStatic && !!p;

  const paint = useCallback((params: Params | null, lbl: string, t: number) => {
    const el = canvas.current;
    const c = el?.getContext("2d");
    if (!el || !c) return;
    c.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    if (params) drawSignal(c, params, lbl, t, fonts.current);
    else drawIdle(c, fonts.current);
  }, []);

  // Resolve the site fonts (next/font variables) and wait for them before the signature is drawn.
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let alive = true;
    const cs = getComputedStyle(el);
    const sans = cs.getPropertyValue("--ff-sans").trim();
    const mono = cs.getPropertyValue("--ff-mono").trim();
    fonts.current = { sans: sans ? `${sans}, sans-serif` : "sans-serif", mono: mono ? `${mono}, monospace` : "monospace" };
    const done = () => {
      if (alive) setFontsReady(true);
    };
    if (!document.fonts) {
      const id = requestAnimationFrame(done);
      return () => {
        alive = false;
        cancelAnimationFrame(id);
      };
    }
    Promise.all([
      document.fonts.load(`400 38px ${fonts.current.sans}`, "SINAL #"),
      document.fonts.load(`400 21px ${fonts.current.mono}`, "ECHO SIGNAL LAB"),
      document.fonts.ready,
    ]).then(done, done);
    return () => {
      alive = false;
    };
  }, []);

  // Paint whenever the signal changes. A new composition resolves from coarse pixels (not in static mode).
  useEffect(() => {
    const el = canvas.current;
    const c = el?.getContext("2d");
    if (!el || !c) return;
    const wantReveal = reveal.current && !!p && !fxIsStatic();
    reveal.current = false;
    paint(p, label, time.current);
    if (!wantReveal) return;

    const full = document.createElement("canvas");
    full.width = el.width;
    full.height = el.height;
    const small = document.createElement("canvas");
    const fc = full.getContext("2d");
    const sc = small.getContext("2d");
    if (!fc || !sc) return;
    fc.drawImage(el, 0, 0);
    let i = 0;
    let timer = 0;
    const stepFn = () => {
      c.setTransform(1, 0, 0, 1, 0, 0);
      if (i >= REVEAL_STEPS.length) {
        c.imageSmoothingEnabled = true;
        c.drawImage(full, 0, 0);
        return;
      }
      const n = REVEAL_STEPS[i++];
      small.width = n;
      small.height = n;
      sc.imageSmoothingEnabled = true;
      sc.drawImage(full, 0, 0, n, n);
      c.imageSmoothingEnabled = false;
      c.drawImage(small, 0, 0, n, n, 0, 0, el.width, el.height);
      timer = window.setTimeout(stepFn, REVEAL_MS);
    };
    stepFn();
    return () => {
      window.clearTimeout(timer);
      c.imageSmoothingEnabled = true;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(full, 0, 0);
    };
  }, [p, label, fontsReady, paint]);

  // Restore a shared signal (#sinal-<hash>) on load and when the hash changes.
  useEffect(() => {
    const restore = (scroll: boolean) => {
      const seed = seedFromHash();
      if (seed === null) return;
      time.current = 0;
      reveal.current = true;
      setAnimating(false);
      setLabel("");
      setMsg("");
      setP(paramsFrom(seed));
      if (scroll) canvas.current?.scrollIntoView({ block: "center" });
    };
    const id = requestAnimationFrame(() => restore(true));
    const onHash = () => restore(true);
    window.addEventListener("hashchange", onHash);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("hashchange", onHash);
    };
  }, []);

  // Optional animation: runs only while the stage is on screen; lite mode draws every other frame.
  useEffect(() => {
    const el = canvas.current;
    if (!running || !p || !el) return;
    let raf = 0;
    let last = 0;
    let frame = 0;
    const half = fx === "lite";
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      time.current += dt;
      if (half && frame++ % 2) return;
      paint(p, label, time.current);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      if (e.isIntersecting) raf = requestAnimationFrame(loop);
    });
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [running, p, label, fx, paint]);

  const generate = (v: number) => {
    const clean = name.trim();
    if (!clean) {
      setError(EMPTY_ERROR);
      return;
    }
    setError("");
    const np = paramsFrom(hashString(clean.toLowerCase(), v));
    // Announced through the polite live region below: the canvas itself is silent.
    setMsg(`Sinal #${code(np.seed)} gerado. Frequência ${np.freq}, simetria ${np.sym}, ${nodes(np)} nós, ritmo ${Math.round(np.rhythm * 100)}.`);
    time.current = 0;
    reveal.current = true;
    setAnimating(false);
    setLabel(clean);
    setP(np);
    track("signal_lab_generate", { variation: v });
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    generate(variation);
  };

  const another = () => {
    const v = variation + 1;
    setVariation(v);
    generate(v);
  };

  const share = async () => {
    if (!p) return;
    const url = `${location.origin}${location.pathname}#sinal-${p.seed.toString(36)}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Meu sinal — Echo Signal Lab", url });
        return;
      } catch (err) {
        if ((err as DOMException)?.name === "AbortError") return; // dismissed by the visitor
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setMsg("Link copiado. Ele carrega apenas o código do sinal, não o texto digitado.");
    } catch {
      setMsg(`Copie o link do seu sinal: ${url}`);
    }
  };

  const download = () => {
    if (!p) return;
    const file = `echo-sinal-${p.seed.toString(36)}.png`;
    canvas.current?.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = file;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, "image/png");
  };

  const dash = <span aria-hidden="true">—</span>;
  const rows: [string, ReactNode][] = [
    ["Frequência", p ? p.freq : dash],
    ["Simetria", p ? p.sym : dash],
    ["Nós", p ? nodes(p) : dash],
    ["Ritmo", p ? Math.round(p.rhythm * 100) : dash],
  ];

  return (
    <div className="grid-page gap-y-[2.6rem] md:grid-rows-[auto_1fr] md:gap-y-[3.4rem]">
      {/* form — right half on desktop, first on mobile */}
      <div className="col-span-4 md:col-span-6 md:col-start-7 md:row-start-1">
        {intro}
        <form className="lab-form mt-[2.2rem] md:mt-[3.2rem]" onSubmit={onSubmit} noValidate>
          <FieldGroup>
            <Input
              id="lab-seed"
              label="Nome da sua marca"
              name="lab-seed"
              data-testid="lab-input"
              className="min-h-11"
              value={name}
              maxLength={60}
              autoComplete="off"
              autoCapitalize="words"
              spellCheck={false}
              enterKeyHint="go"
              placeholder={narrow ? "Marca, palavra ou ideia" : "Uma marca, uma palavra, uma ideia"}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError("");
                if (msg) setMsg("");
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "lab-err" : "lab-help"}
            />
          </FieldGroup>
          <FieldError id="lab-err" data-testid="lab-error" role="alert" className="pb-0 pt-3">
            {error}
          </FieldError>
          <div className="mt-[1.1rem] flex flex-wrap items-start justify-between gap-x-gutter gap-y-4">
            <Cta type="submit" data-testid="lab-submit">
              Gerar meu sinal
            </Cta>
            <div id="lab-help" className="max-w-[26em] md:max-w-[22em] md:pt-[0.5em]">
              {privacy}
            </div>
          </div>
        </form>
      </div>

      {/* stage — hard ink square, left half on desktop */}
      <figure className="col-span-4 md:col-span-6 md:col-start-1 md:row-span-2 md:row-start-1 md:self-start">
        <MediaBlock aspect="square" className="lab-stage">
          <canvas
            ref={canvas}
            width={SIZE * SCALE}
            height={SIZE * SCALE}
            data-testid="lab-canvas"
            data-state={p ? "signal" : "idle"}
            role="img"
            aria-label={
              p
                ? `Composição generativa do sinal ${code(p.seed)}: anéis segmentados de linha única, campo de meio-tom e ${nodes(p)} nós em cruz, em verde-lima e off-white sobre preto. Frequência ${p.freq}, simetria ${p.sym}, ritmo ${Math.round(p.rhythm * 100)}.`
                : "Área da composição generativa. Aguardando sinal."
            }
          />
          {!p && (
            <p aria-hidden="true" className="voice-ui pointer-events-none absolute bottom-[3.2%] left-[4.6%]">
              Aguardando sinal
            </p>
          )}
        </MediaBlock>
        <figcaption className="text-small text-soft mt-3 flex justify-between gap-gutter">
          <span>Fig. 07</span>
          <span className="text-right">{p ? `Sinal #${code(p.seed)}` : "Composição generativa"}</span>
        </figcaption>
      </figure>

      {/* readout + actions */}
      <div className="col-span-4 md:col-span-6 md:col-start-7 md:row-start-2">
        <dl data-testid="lab-params" className="lab-params voice-ui border-b-2">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-gutter border-t-2 py-[max(0.34em,9px)]">
              <dt>{k}</dt>
              <dd className={cn("tabular-nums", !p && "text-soft")}>{v}</dd>
            </div>
          ))}
        </dl>

        {p ? (
          <div className="mt-[2.2rem] md:mt-[3.2rem]">
            {!isStatic && (
              <Action onClick={() => setAnimating((a) => !a)}>{running ? "Pausar frequência" : "Explorar minha frequência"}</Action>
            )}
            {label ? <Action onClick={another}>Gerar outra composição</Action> : null}
            <Action arrow="arrow-up-right" onClick={share}>
              Compartilhar meu sinal
            </Action>
            <Action arrow="arrow-down" last onClick={download}>
              Baixar minha composição
            </Action>
          </div>
        ) : null}

        <Small aria-live="polite" className={cn("text-current break-words font-medium", msg && "mt-4")}>
          {msg}
        </Small>
        <div className="mt-4 max-w-[30em]">{disclaimer}</div>
      </div>
    </div>
  );
}
