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
 * Nodes start undiscovered: the network only appears where signals reach it.
 * Every budget (nodes, waves, packets, depth, DPR) is capped per tier and the
 * tier is lowered automatically when measured frame time is poor.
 */

interface Props {
  /** Emitter anchor as fraction of width/height (desktop, mobile). */
  anchor?: { x: number; y: number; mx: number; my: number };
  seed?: number;
  className?: string;
}

const BUDGET: Record<Exclude<Tier, "static">, { density: number; min: number; max: number; waves: number; packets: number; depth: number; dpr: number; every: number; trails: boolean }> = {
  ultra: { density: 9000, min: 70, max: 190, waves: 10, packets: 160, depth: 3, dpr: 2, every: 3.0, trails: true },
  balanced: { density: 14000, min: 45, max: 120, waves: 7, packets: 90, depth: 2, dpr: 1.5, every: 3.6, trails: false },
  lite: { density: 24000, min: 26, max: 64, waves: 4, packets: 40, depth: 1, dpr: 1, every: 4.6, trails: false },
};

const LIME = "196,232,91";
const IVORY = "242,241,220";

interface Wave { x: number; y: number; r: number; e0: number; depth: number; hit: Uint8Array; alive: boolean; maxR: number; speed: number; }
interface Packet { a: number; b: number; t: number; e: number; alive: boolean; }

export default function ResonanceEngine({ anchor = { x: 0.74, y: 0.52, mx: 0.5, my: 0.8 }, seed = 7840, className }: Props) {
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
    let pointer = { x: -9999, y: -9999, active: false };
    let raf = 0, running = false, visible = true, last = 0, sinceEmit = 0, time = 0;
    let frameAcc = 0, frameCount = 0, lastEmitAt = 0, revealed = false;
    let nSignals = 0, nEchoes = 0, lastStats = 0;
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

      N = Math.round(Math.min(b.max, Math.max(b.min, (W * H) / b.density)));
      px = new Float32Array(N); py = new Float32Array(N); ph = new Float32Array(N);
      energy = new Float32Array(N); seen = new Float32Array(N);
      const r = rng(seed);
      // Mitchell best-candidate sampling: even, organic distribution.
      for (let i = 0; i < N; i++) {
        let bx = 0, by = 0, bd = -1;
        for (let k = 0; k < 8; k++) {
          const cx = r() * W, cy = r() * H;
          let md = Infinity;
          for (let j = 0; j < i; j++) {
            const dx = px[j] - cx, dy = py[j] - cy;
            const d = dx * dx + dy * dy;
            if (d < md) md = d;
          }
          const de = (cx - ex) ** 2 + (cy - ey) ** 2; // keep the voice clear
          if (de < 60 * 60) md *= 0.1;
          if (md > bd) { bd = md; bx = cx; by = cy; }
        }
        px[i] = bx; py[i] = by; ph[i] = r() * Math.PI * 2;
      }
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

    function draw() {
      const c = ctx!;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const b = budget();
      c.fillStyle = b.trails && tier !== "static" ? "rgba(10,10,10,0.34)" : "#0A0A0A";
      c.fillRect(0, 0, W, H);
      positions();

      // Base network: one stroke for all discovered edges.
      c.lineWidth = 1;
      c.strokeStyle = `rgba(${IVORY},0.13)`;
      c.beginPath();
      for (const [a, bb] of edges) {
        if (seen[a] < 0.5 || seen[bb] < 0.5) continue;
        c.moveTo(qx[a], qy[a]); c.lineTo(qx[bb], qy[bb]);
      }
      c.stroke();
      // Active edges, bucketed by intensity to limit state changes.
      for (let k = 1; k <= 3; k++) {
        const lo = k / 4;
        c.strokeStyle = `rgba(${LIME},${0.12 + k * 0.14})`;
        c.beginPath();
        let any = false;
        for (const [a, bb] of edges) {
          const e = Math.min(energy[a], energy[bb]);
          if (e < lo || e >= lo + 0.25 && k < 3) continue;
          c.moveTo(qx[a], qy[a]); c.lineTo(qx[bb], qy[bb]); any = true;
        }
        if (any) c.stroke();
      }

      // Waves: segmented rings + a fainter echo ring.
      for (const w of waves) {
        if (!w.alive) continue;
        const e = Math.max(0, w.e0 * (1 - w.r / w.maxR));
        const seg = Math.max(4, w.r * 0.09);
        c.setLineDash([seg, seg * 0.55]);
        c.lineDashOffset = -time * 30;
        c.strokeStyle = `rgba(${LIME},${0.55 * e})`;
        c.lineWidth = w.depth === 0 ? 1.4 : 1;
        c.beginPath(); c.arc(w.x, w.y, w.r, 0, Math.PI * 2); c.stroke();
        if (w.depth === 0 && w.r > 24) {
          c.strokeStyle = `rgba(${IVORY},${0.16 * e})`;
          c.beginPath(); c.arc(w.x, w.y, w.r * 0.84, 0, Math.PI * 2); c.stroke();
        }
      }
      c.setLineDash([]);

      // Packets travelling along edges.
      c.fillStyle = `rgb(${LIME})`;
      for (const p of packets) {
        if (!p.alive) continue;
        const x = qx[p.a] + (qx[p.b] - qx[p.a]) * p.t;
        const y = qy[p.a] + (qy[p.b] - qy[p.a]) * p.t;
        c.globalAlpha = Math.min(1, p.e + 0.2);
        c.fillRect(x - 1.5, y - 1.5, 3, 3);
      }
      c.globalAlpha = 1;

      // Nodes as pixel crosses.
      for (let i = 0; i < N; i++) {
        const s = seen[i];
        if (s <= 0.02) continue;
        const e = energy[i];
        const u = e > 0.2 ? 2.4 : 1.8;
        const x = Math.round(qx[i]), y = Math.round(qy[i]);
        if (e > 0.2) { c.fillStyle = `rgba(${LIME},${0.35 + e * 0.65})`; }
        else { c.fillStyle = `rgba(${IVORY},${0.5 * Math.min(1, s)})`; }
        c.fillRect(x - u / 2, y - u * 1.5, u, u * 3);
        c.fillRect(x - u * 1.5, y - u / 2, u * 3, u);
      }

      // The voice: the emitter's segmented signature.
      const pulse = tier === "static" ? 0.5 : (Math.sin(time * 2.2) + 1) / 2;
      c.fillStyle = `rgb(${LIME})`;
      c.fillRect(ex - 3, ey - 9, 6, 18);
      c.fillRect(ex - 9, ey - 3, 18, 6);
      c.strokeStyle = `rgba(${LIME},${0.35 + pulse * 0.4})`;
      c.lineWidth = 1.5;
      c.setLineDash([6, 5]);
      c.beginPath(); c.arc(ex, ey, 22 + pulse * 4, 0, Math.PI * 2); c.stroke();
      c.setLineDash([]);
    }

    function renderStatic() {
      // Pre-simulate a few seconds so the static frame shows a living network.
      time = 0;
      emit(ex, ey, 1, 0);
      for (let t = 0; t < 2.4; t += 1 / 30) step(1 / 30);
      seen.fill(1);
      draw();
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
      if (tier === "static") { emit(x, y, 1, 0); for (let t = 0; t < 1.2; t += 1 / 30) step(1 / 30); draw(); return; }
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

    const onLost = (e: Event) => { e.preventDefault(); stop(); };
    const onRestored = () => { ctx = canvas.getContext("2d", { alpha: false }); build(); sync(); };
    canvas.addEventListener("contextlost", onLost);
    canvas.addEventListener("contextrestored", onRestored);

    return () => {
      stop();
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
