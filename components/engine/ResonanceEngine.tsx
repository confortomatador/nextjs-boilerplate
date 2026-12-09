"use client";

import { useEffect, useRef } from "react";
import { downgrade, getFx, initialTier, onFx, type Tier } from "@/lib/fx";
import { rng } from "@/lib/seed";
import { track } from "@/lib/track";

/**
 * ECHO RESONANCE ENGINE
 *
 * A bounded signal-propagation simulation rendered with Canvas 2D:
 *   voice (emitter) → signal (wave) → connection (node activation)
 *   → propagation (packets along graph edges) → amplification (secondary
 *   waves, depth-limited) → relevance (the network becomes visible) → decay.
 *
 * Look (v3, "editorial rail"): ink ground, 1px monoline, lime + paper only. Voices are drawn as
 * pixel crosses (the brand picto), signals as segmented rings. Nothing glows, nothing trails.
 * Elements of the host marked `data-engine-clear` (headline, captions) are kept free of nodes
 * and edges, so type never sits on top of the network.
 * The voice's reticle (cross, segmented ring, axis) needs a free band around the emitter: it is
 * scaled down to the room there is and, when the band is too thin for it to read (compact heroes on
 * short / landscape phones), it is not drawn at all — the network and the signals stay, quieter.
 *
 * Nodes start undiscovered: the network only appears where signals reach it.
 * Every budget (nodes, waves, packets, depth, DPR) is capped per tier and the
 * tier is lowered automatically when measured frame time is poor.
 */

interface Props {
  /**
   * Emitter anchor as fraction of width/height (desktop, mobile). If the host contains an element
   * marked `data-engine-anchor`, its vertical centre wins (and, on mobile, its horizontal centre too),
   * so the voice always sits in the free band of the layout.
   */
  anchor?: { x: number; y: number; mx: number; my: number };
  seed?: number;
  className?: string;
}

const BUDGET: Record<Exclude<Tier, "static">, { density: number; min: number; max: number; waves: number; packets: number; depth: number; dpr: number; every: number; trails: boolean }> = {
  ultra: { density: 15000, min: 40, max: 120, waves: 8, packets: 90, depth: 3, dpr: 2, every: 3.2, trails: false },
  balanced: { density: 21000, min: 30, max: 84, waves: 6, packets: 56, depth: 2, dpr: 2, every: 3.8, trails: false },
  lite: { density: 32000, min: 18, max: 48, waves: 4, packets: 28, depth: 1, dpr: 1.5, every: 4.8, trails: false },
};

const LIME = "196,232,91";
const IVORY = "245,245,234";
const INK = "#0A0A0A";
const TAU = Math.PI * 2;

interface Wave { x: number; y: number; r: number; e0: number; depth: number; hit: Uint8Array; alive: boolean; maxR: number; speed: number; }
interface Packet { a: number; b: number; t: number; e: number; alive: boolean; }

export default function ResonanceEngine({ anchor = { x: 0.64, y: 0.48, mx: 0.5, my: 0.42 }, seed = 7840, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const host = canvas.parentElement as HTMLElement;
    let ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let tier: Tier = initialTier(getFx());
    let W = 0, H = 0, dpr = 1;
    let N = 0;
    let px = new Float32Array(0), py = new Float32Array(0), ph = new Float32Array(0);
    let energy = new Float32Array(0), seen = new Float32Array(0);
    let adj: number[][] = [];
    let edges: [number, number][] = [];
    let waves: Wave[] = [];
    let packets: Packet[] = [];
    let ex = 0, ey = 0; // emitter
    let vs = 1; // reticle scale (1 = full size); 0 = no room, the reticle is not drawn
    let quiet = 1; // signal ring strength near type: 0 = compact hero (faint) … 1 = roomy band (full)
    let clear: { x0: number; y0: number; x1: number; y1: number }[] = [];
    const reach = [0, 0, 0, 0]; // axis length: left, right, up, down
    const inClear = (x: number, y: number) => {
      for (const q of clear) if (x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1) return true;
      return false;
    };
    let pointer = { x: -9999, y: -9999, active: false };
    let raf = 0, running = false, visible = true, last = 0, sinceEmit = 0, time = 0;
    let frameAcc = 0, frameCount = 0, lastEmitAt = 0, revealed = false;
    let nSignals = 0, nEchoes = 0, lastStats = 0;
    let gone = false;
    const random = rng(seed);

    const budget = () => BUDGET[tier === "static" ? "lite" : tier];

    function build() {
      const rect = host.getBoundingClientRect();
      W = Math.max(1, rect.width);
      H = Math.max(1, rect.height);
      const b = budget();
      dpr = Math.min(window.devicePixelRatio || 1, b.dpr);
      canvas!.width = Math.round(W * dpr);
      canvas!.height = Math.round(H * dpr);
      canvas!.style.width = `${W}px`;
      canvas!.style.height = `${H}px`;
      const mobile = W < 720;
      ex = (mobile ? anchor.mx : anchor.x) * W;
      ey = (mobile ? anchor.my : anchor.y) * H;
      const band = host.querySelector<HTMLElement>("[data-engine-anchor]");
      if (band) {
        const q = band.getBoundingClientRect();
        if (q.width > 0) {
          ey = q.top - rect.top + q.height / 2;
          if (mobile) ex = q.left - rect.left + q.width / 2;
        }
      }
      ex = Math.round(ex); ey = Math.round(ey);
      // Type stays clear: no voices or links under anything marked data-engine-clear.
      const pad = mobile ? 12 : 22;
      let covered = 0;
      clear = [];
      host.querySelectorAll<HTMLElement>("[data-engine-clear]").forEach((el) => {
        const q = el.getBoundingClientRect();
        if (q.width < 2 || q.height < 2) return;
        clear.push({ x0: q.left - rect.left - pad, y0: q.top - rect.top - pad, x1: q.right - rect.left + pad, y1: q.bottom - rect.top + pad });
        covered += (q.width + pad * 2) * (q.height + pad * 2);
      });
      const free = Math.max(0.3, 1 - covered / (W * H));
      // Room for the reticle: distance from the voice to the nearest type above / below it (or the
      // edge of the block). Full size needs 39px each way (ring 33 + 6 of air); under half size it
      // would read as a smudge between two lines of type, so it is dropped.
      let room = Math.min(ey, H - ey);
      for (const q of clear) {
        if (q.x1 - pad < ex - 36 || q.x0 + pad > ex + 36) continue;
        const top = q.y0 + pad, bottom = q.y1 - pad;
        room = Math.min(room, bottom <= ey ? ey - bottom : top >= ey ? top - ey : 0);
      }
      vs = Math.min(1, (room - 6) / 33);
      if (vs < 0.5) vs = 0;
      quiet = Math.max(0, Math.min(1, (room - 40) / 60));
      // The axis through the voice stops before it would run under type.
      const maxReach = Math.min(W, H) * 0.34;
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (let d = 0; d < 4; d++) {
        let t = 46 * vs;
        while (t < maxReach && !inClear(ex + dirs[d][0] * (t + 8), ey + dirs[d][1] * (t + 8))) t += 8;
        reach[d] = vs ? Math.min(t, maxReach) : 0;
      }

      N = Math.round(Math.min(b.max, Math.max(b.min, ((W * H) / b.density) * free)));
      px = new Float32Array(N); py = new Float32Array(N); ph = new Float32Array(N);
      energy = new Float32Array(N); seen = new Float32Array(N);
      const r = rng(seed);
      // Mitchell best-candidate sampling: even, organic distribution. Candidates under type are
      // rejected outright; if a voice finds no free spot, the network is simply smaller.
      let placed = 0;
      for (let i = 0; i < N; i++) {
        let bx = 0, by = 0, bd = -1, valid = 0;
        for (let k = 0; k < 40 && valid < 8; k++) {
          const cx = r() * W, cy = r() * H;
          if (inClear(cx, cy)) continue;
          valid++;
          let md = Infinity;
          for (let j = 0; j < placed; j++) {
            const dx = px[j] - cx, dy = py[j] - cy;
            const d = dx * dx + dy * dy;
            if (d < md) md = d;
          }
          const de = (cx - ex) ** 2 + (cy - ey) ** 2; // keep the voice clear
          if (de < 84 * 84) md *= 0.1;
          // Stay off the very edge so crosses are never cut by the block.
          if (cx < 14 || cy < 14 || cx > W - 14 || cy > H - 14) md *= 0.05;
          if (md > bd) { bd = md; bx = cx; by = cy; }
        }
        if (bd < 0) continue;
        px[placed] = bx; py[placed] = by; ph[placed] = r() * Math.PI * 2;
        placed++;
      }
      N = placed;
      // k-nearest graph (k=3), undirected, deduplicated.
      adj = Array.from({ length: N }, () => []);
      const set = new Set<number>();
      edges = [];
      for (let i = 0; i < N; i++) {
        const near: [number, number][] = [];
        for (let j = 0; j < N; j++) {
          if (i === j) continue;
          const d = (px[i] - px[j]) ** 2 + (py[i] - py[j]) ** 2;
          if (near.length < 3) { near.push([d, j]); near.sort((a, b2) => a[0] - b2[0]); }
          else if (d < near[2][0]) { near[2] = [d, j]; near.sort((a, b2) => a[0] - b2[0]); }
        }
        for (const [, j] of near) {
          const key = i < j ? i * 4096 + j : j * 4096 + i;
          if (set.has(key)) continue;
          set.add(key);
          let crosses = false;
          for (let q = 1; q < 8 && !crosses; q++) crosses = inClear(px[i] + ((px[j] - px[i]) * q) / 8, py[i] + ((py[j] - py[i]) * q) / 8);
          if (crosses) continue;
          edges.push([i, j]);
          adj[i].push(j); adj[j].push(i);
        }
      }
      waves = [];
      packets = Array.from({ length: b.packets }, () => ({ a: 0, b: 0, t: 0, e: 0, alive: false }));
      // Once the network has been discovered, a rebuild keeps it visible.
      if (tier === "static" || revealed) seen.fill(1);
    }

    function emit(x: number, y: number, e0: number, depth: number) {
      const b = budget();
      let w = waves.find((q) => !q.alive);
      if (!w) {
        if (waves.length >= b.waves) return;
        w = { x, y, r: 0, e0, depth, hit: new Uint8Array(N), alive: true, maxR: 0, speed: 0 };
        waves.push(w);
      }
      if (w.hit.length !== N) w.hit = new Uint8Array(N);
      else w.hit.fill(0);
      w.x = x; w.y = y; w.r = 0; w.e0 = e0; w.depth = depth; w.alive = true;
      if (depth === 0) nSignals++;
      w.maxR = Math.hypot(W, H) * (depth === 0 ? 0.75 : 0.22);
      w.speed = depth === 0 ? Math.max(160, Math.min(W, 1400) * 0.32) : 120;
    }

    function sendPacket(a: number, bIdx: number, e: number) {
      const p = packets.find((q) => !q.alive);
      if (!p) return;
      p.a = a; p.b = bIdx; p.t = 0; p.e = e; p.alive = true;
    }

    function step(dt: number) {
      const b = budget();
      time += dt;
      sinceEmit += dt;
      if (sinceEmit > b.every) { sinceEmit = 0; emit(ex, ey, 1, 0); }

      for (const w of waves) {
        if (!w.alive) continue;
        w.r += w.speed * dt;
        const e = w.e0 * (1 - w.r / w.maxR);
        if (e <= 0.04) { w.alive = false; if (w.depth === 0) revealed = true; continue; }
        const r2 = w.r * w.r;
        for (let i = 0; i < N; i++) {
          if (w.hit[i]) continue;
          const dx = px[i] - w.x, dy = py[i] - w.y;
          if (dx * dx + dy * dy > r2) continue;
          w.hit[i] = 1;
          nEchoes++;
          energy[i] = Math.min(1, Math.max(energy[i], e));
          seen[i] = Math.min(1, seen[i] + 0.5 + e);
          // Amplification: bounded secondary signals.
          if (w.depth < b.depth && e > 0.35 && random() < 0.05 * e) emit(px[i], py[i], e * 0.6, w.depth + 1);
          if (e > 0.25 && random() < 0.35 * e) {
            const nb = adj[i];
            if (nb.length) sendPacket(i, nb[(random() * nb.length) | 0], e * 0.8);
          }
        }
      }
      for (const p of packets) {
        if (!p.alive) continue;
        const len = Math.hypot(px[p.b] - px[p.a], py[p.b] - py[p.a]) || 1;
        p.t += (dt * 220) / len;
        if (p.t >= 1) {
          p.alive = false;
          energy[p.b] = Math.min(1, energy[p.b] + p.e * 0.5);
          seen[p.b] = Math.min(1, seen[p.b] + 0.4);
          if (p.e > 0.18 && random() < 0.6) {
            const nb = adj[p.b];
            const next = nb[(random() * nb.length) | 0];
            if (next !== p.a) sendPacket(p.b, next, p.e * 0.62);
          }
        }
      }
      if (time - lastStats > 0.3) {
        lastStats = time;
        window.dispatchEvent(new CustomEvent("echo:stats", { detail: { signals: nSignals, echoes: nEchoes } }));
      }
      const decay = Math.exp(-dt * 1.3);
      for (let i = 0; i < N; i++) energy[i] *= decay;
    }

    // Node positions with drift + magnetic displacement near the pointer.
    const qx = new Float32Array(512), qy = new Float32Array(512);
    function positions() {
      const amp = tier === "static" ? 0 : 3;
      for (let i = 0; i < N; i++) {
        let x = px[i] + Math.sin(time * 0.4 + ph[i]) * amp;
        let y = py[i] + Math.cos(time * 0.33 + ph[i] * 1.3) * amp;
        if (pointer.active) {
          const dx = x - pointer.x, dy = y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 160 * 160) {
            const f = (1 - Math.sqrt(d2) / 160) * 14;
            const d = Math.sqrt(d2) || 1;
            x += (dx / d) * f; y += (dy / d) * f;
          }
        }
        qx[i] = x; qy[i] = y;
      }
    }

    /** Outline of the brand pixel cross (five pixels), centred on x,y; u = one pixel. */
    function crossPath(c: CanvasRenderingContext2D, x: number, y: number, u: number) {
      const h = u / 2, f = u * 1.5;
      c.moveTo(x - h, y - f); c.lineTo(x + h, y - f); c.lineTo(x + h, y - h); c.lineTo(x + f, y - h);
      c.lineTo(x + f, y + h); c.lineTo(x + h, y + h); c.lineTo(x + h, y + f); c.lineTo(x - h, y + f);
      c.lineTo(x - h, y + h); c.lineTo(x - f, y + h); c.lineTo(x - f, y - h); c.lineTo(x - h, y - h);
      c.closePath();
    }
    /** A ring cut in `n` equal dashes, like the segmented-ring picto. */
    function segRing(c: CanvasRenderingContext2D, x: number, y: number, r: number, n: number, fill: number, rot: number) {
      const seg = (TAU * r) / n;
      c.setLineDash([seg * fill, seg * (1 - fill)]);
      c.lineDashOffset = -rot * seg;
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    }

    function draw() {
      const c = ctx!;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.fillStyle = INK;
      c.fillRect(0, 0, W, H);
      positions();
      c.lineWidth = 1;
      c.lineCap = "butt";
      c.lineJoin = "miter";

      // Registration marks through the voice: a fine axis, as on a technical sheet.
      c.strokeStyle = `rgba(${IVORY},0.16)`;
      c.beginPath();
      const a0 = 46 * vs;
      for (let d = 0; d < 4; d++) {
        const len = reach[d];
        if (len < 60) continue;
        const sx = d === 0 ? -1 : d === 1 ? 1 : 0, sy = d === 2 ? -1 : d === 3 ? 1 : 0;
        // main stroke
        c.moveTo(ex + sx * a0 + (sy ? 0.5 : 0), ey + sy * a0 + (sx ? 0.5 : 0));
        c.lineTo(ex + sx * len + (sy ? 0.5 : 0), ey + sy * len + (sx ? 0.5 : 0));
        // three ticks
        for (let k = 1; k <= 3; k++) {
          const t = Math.round(a0 + ((len - a0) * k) / 3) - 0.5;
          if (sx) { c.moveTo(ex + sx * t, ey - 4); c.lineTo(ex + sx * t, ey + 5); }
          else { c.moveTo(ex - 4, ey + sy * t); c.lineTo(ex + 5, ey + sy * t); }
        }
      }
      c.stroke();

      // Base network: one stroke for all discovered edges.
      c.strokeStyle = `rgba(${IVORY},0.2)`;
      c.beginPath();
      for (const [a, bb] of edges) {
        if (seen[a] < 0.5 || seen[bb] < 0.5) continue;
        c.moveTo(qx[a], qy[a]); c.lineTo(qx[bb], qy[bb]);
      }
      c.stroke();
      // Active edges, bucketed by intensity to limit state changes.
      for (let k = 1; k <= 3; k++) {
        const lo = k / 4;
        c.strokeStyle = `rgba(${LIME},${0.3 + k * 0.22})`;
        c.beginPath();
        let any = false;
        for (const [a, bb] of edges) {
          const e = Math.min(energy[a], energy[bb]);
          if (e < lo || e >= lo + 0.25 && k < 3) continue;
          c.moveTo(qx[a], qy[a]); c.lineTo(qx[bb], qy[bb]); any = true;
        }
        if (any) c.stroke();
      }

      // Signals: segmented lime rings, each followed by a fine paper echo. Amplified echoes are plain paper rings.
      for (const w of waves) {
        if (!w.alive || w.r < 2) continue;
        const e = Math.max(0, w.e0 * (1 - w.r / w.maxR));
        if (w.depth === 0) {
          // In a compact hero the signal crosses type from its first pixels, where it is brightest:
          // the thinner the free band, the fainter the ring (full strength from ~100px of room each way).
          const full = Math.min(1, 0.2 + e * 0.9), faint = 0.1 + e * 0.24;
          c.strokeStyle = `rgba(${LIME},${faint + (full - faint) * quiet})`;
          segRing(c, w.x, w.y, w.r, 32, 0.72, time * 0.6);
          c.setLineDash([]);
          if (w.r > 30 && quiet > 0.5) {
            c.strokeStyle = `rgba(${IVORY},${0.34 * e})`;
            c.beginPath(); c.arc(w.x, w.y, w.r * 0.86, 0, TAU); c.stroke();
          }
        } else {
          c.strokeStyle = `rgba(${IVORY},${Math.min(0.8, 0.15 + e * 1.1)})`;
          c.beginPath(); c.arc(w.x, w.y, w.r, 0, TAU); c.stroke();
        }
      }
      c.setLineDash([]);

      // Packets travelling along edges: one lime pixel each.
      c.fillStyle = `rgb(${LIME})`;
      for (const p of packets) {
        if (!p.alive) continue;
        const x = qx[p.a] + (qx[p.b] - qx[p.a]) * p.t;
        const y = qy[p.a] + (qy[p.b] - qy[p.a]) * p.t;
        c.globalAlpha = Math.min(1, p.e + 0.3);
        c.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
      }
      c.globalAlpha = 1;

      // Voices. Resting: a fine plus (every seventh a small outlined pixel cross). Reached by a
      // signal: an outlined lime pixel cross; strongly resonating: a solid one.
      c.strokeStyle = `rgba(${IVORY},0.62)`;
      c.beginPath();
      for (let i = 0; i < N; i++) {
        if (seen[i] < 0.5 || energy[i] > 0.2) continue;
        const x = Math.round(qx[i]) + 0.5, y = Math.round(qy[i]) + 0.5;
        if (i % 7 === 0) crossPath(c, x, y, 3);
        else { c.moveTo(x - 4, y); c.lineTo(x + 4, y); c.moveTo(x, y - 4); c.lineTo(x, y + 4); }
      }
      c.stroke();
      // Knock the network out from inside the outlined crosses so they read as glyphs.
      c.fillStyle = INK;
      c.strokeStyle = `rgb(${LIME})`;
      for (let i = 0; i < N; i++) {
        const e = energy[i];
        if (e <= 0.2 || seen[i] <= 0.02) continue;
        const x = Math.round(qx[i]) + 0.5, y = Math.round(qy[i]) + 0.5;
        const u = i % 7 === 0 ? 5 : 4;
        c.beginPath();
        crossPath(c, x, y, u);
        if (e > 0.62) { c.fillStyle = `rgb(${LIME})`; c.fill(); c.fillStyle = INK; }
        else { c.fill(); c.globalAlpha = Math.min(1, 0.35 + e * 1.1); c.stroke(); c.globalAlpha = 1; }
      }

      // The voice: a solid lime pixel cross inside its segmented ring.
      if (vs) {
        const pulse = tier === "static" ? 0.5 : (Math.sin(time * 2.2) + 1) / 2;
        c.fillStyle = INK;
        c.beginPath(); c.arc(ex, ey, 40 * vs, 0, TAU); c.fill();
        c.fillStyle = `rgb(${LIME})`;
        c.beginPath(); crossPath(c, ex, ey, Math.max(5, Math.round(8 * vs))); c.fill();
        c.strokeStyle = `rgb(${LIME})`;
        c.lineWidth = 1.5;
        segRing(c, ex, ey, (30 + pulse * 3) * vs, 8, 0.73, tier === "static" ? 0.36 : time * 0.25);
        c.setLineDash([]);
        c.lineWidth = 1;
      }
    }

    /** Counters for HeroStats. Deferred a frame so listeners mounted after the engine still get it. */
    function publish() {
      const detail = { signals: nSignals, echoes: nEchoes };
      requestAnimationFrame(() => { if (!gone) window.dispatchEvent(new CustomEvent("echo:stats", { detail })); });
    }

    function renderStatic() {
      // Pre-simulate a few seconds so the static frame shows a living network.
      time = 0;
      emit(ex, ey, 1, 0);
      for (let t = 0; t < 1.15; t += 1 / 30) step(1 / 30);
      seen.fill(1);
      draw();
      publish();
    }

    function loop(now: number) {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      const dtMs = last ? now - last : 16;
      last = now;
      if (tier === "lite" && dtMs < 30 && frameCount % 2 === 1) { frameCount++; return; }
      const dt = Math.min(0.05, dtMs / 1000);
      step(dt);
      draw();
      // Frame-time monitoring → adaptive downgrade (auto mode only).
      frameAcc += dtMs; frameCount++;
      if (frameCount >= 90) {
        const avg = frameAcc / frameCount;
        frameAcc = 0; frameCount = 0;
        if (getFx() === "auto" && avg > 26 && tier !== "lite") {
          tier = downgrade(tier);
          build();
        }
      }
    }

    function start() {
      if (running || tier === "static") return;
      running = true; last = 0;
      raf = requestAnimationFrame(loop);
    }
    function stop() { running = false; cancelAnimationFrame(raf); }
    function sync() {
      if (tier === "static") { stop(); renderStatic(); return; }
      if (visible && document.visibilityState === "visible") start(); else stop();
    }

    build();
    if (tier === "static") renderStatic();
    else { emit(ex, ey, 1, 0); sync(); }

    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; sync(); }, { threshold: 0 });
    io.observe(canvas);
    let resizeT = 0;
    const ro = new ResizeObserver(() => {
      const r = host.getBoundingClientRect();
      // Ignore no-op notifications (including the initial one) and toolbar-only height jitter on mobile.
      if (Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 80) return;
      clearTimeout(resizeT);
      resizeT = window.setTimeout(() => {
        build();
        if (tier === "static") renderStatic(); else emit(ex, ey, 1, 0);
      }, 120);
    });
    ro.observe(host);
    const onVis = () => sync();
    document.addEventListener("visibilitychange", onVis);

    const local = (cx: number, cy: number) => {
      const r = canvas.getBoundingClientRect();
      return { x: cx - r.left, y: cy - r.top };
    };
    const signalAt = (x: number, y: number, source: string) => {
      const now = performance.now();
      if (now - lastEmitAt < 180) return;
      lastEmitAt = now;
      if (tier === "static") { emit(x, y, 1, 0); for (let t = 0; t < 1.2; t += 1 / 30) step(1 / 30); draw(); publish(); return; }
      emit(x, y, 1, 0);
      track("resonance_interaction", { source });
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("a,button,input,textarea,select,label")) return;
      const p = local(e.clientX, e.clientY);
      signalAt(p.x, p.y, "pointer");
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const p = local(e.clientX, e.clientY);
      pointer = { x: p.x, y: p.y, active: true };
    };
    const onLeave = () => { pointer.active = false; };
    const onSignal = (e: Event) => {
      const d = (e as CustomEvent<{ x?: number; y?: number; source?: string }>).detail || {};
      if (d.x == null || d.y == null) signalAt(ex, ey, d.source || "button");
      else { const p = local(d.x, d.y); signalAt(p.x, p.y, d.source || "ui"); }
    };
    host.addEventListener("pointerdown", onDown);
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    window.addEventListener("echo:signal", onSignal);

    const offFx = onFx((mode) => {
      tier = initialTier(mode);
      stop();
      build();
      if (tier === "static") renderStatic(); else { emit(ex, ey, 1, 0); sync(); }
    });

    // Layout (and therefore the clear zones) moves when the web fonts arrive.
    document.fonts?.ready.then(() => {
      if (gone) return;
      const keep = revealed;
      build();
      revealed = keep;
      if (tier === "static") renderStatic(); else emit(ex, ey, 1, 0);
    });

    // Links inside the host: `data-resonate` sends a signal from the link on mouse hover,
    // `data-cta-location` records the primary CTA click (no personal data).
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-resonate]");
      if (!el || (e.relatedTarget instanceof Node && el.contains(e.relatedTarget))) return;
      const r = el.getBoundingClientRect();
      const p = local(r.left + r.width / 2, r.top + r.height / 2);
      signalAt(p.x, p.y, "cta");
    };
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-cta-location]");
      if (el) track("primary_cta_click", { location: el.dataset.ctaLocation || "hero" });
    };
    host.addEventListener("pointerover", onOver);
    host.addEventListener("click", onClick);

    const onLost = (e: Event) => { e.preventDefault(); stop(); };
    const onRestored = () => { ctx = canvas.getContext("2d", { alpha: false }); build(); sync(); };
    canvas.addEventListener("contextlost", onLost);
    canvas.addEventListener("contextrestored", onRestored);

    return () => {
      gone = true;
      stop();
      clearTimeout(resizeT);
      host.removeEventListener("pointerover", onOver);
      host.removeEventListener("click", onClick);
      io.disconnect(); ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("echo:signal", onSignal);
      canvas.removeEventListener("contextlost", onLost);
      canvas.removeEventListener("contextrestored", onRestored);
      offFx();
    };
  }, [anchor.x, anchor.y, anchor.mx, anchor.my, seed]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
