"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { NAV } from "@/lib/brand";
import { getFx, onFx, setFx, type FxMode } from "@/lib/fx";
import { track } from "@/lib/track";
import { PixelCross } from "./Glyphs";

const FX_LABEL: Record<FxMode, string> = { auto: "Automático", full: "Completo", lite: "Leve", static: "Estático" };

function FxControl() {
  const mode = useSyncExternalStore(onFx, getFx, () => "auto" as FxMode);
  return (
    <label className="fx">
      <span className="sr-only">Efeitos visuais</span>
      <span className="fx-k" aria-hidden="true">FX</span>
      <select
        value={mode}
        onChange={(e) => {
          setFx(e.target.value as FxMode);
        }}
      >
        {(Object.keys(FX_LABEL) as FxMode[]).map((m) => (
          <option key={m} value={m}>
            {FX_LABEL[m]}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function Header() {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const [active, setActive] = useState("#inicio");
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  // Hide on scroll down, reveal on scroll up. Never hidden near the top.
  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        setSolid(y > 40);
        setHidden(y > 400 && y > lastY + 4);
        if (y < lastY - 4 || y < 400) setHidden(false);
        lastY = y;
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Active section.
  useEffect(() => {
    const ids = NAV.map((n) => n.href.slice(1));
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(`#${e.target.id}`);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Mobile menu: Escape closes, focus is trapped and restored.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const first = panel.current?.querySelector<HTMLElement>("a,button,select");
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); toggle.current?.focus(); }
      if (e.key === "Tab" && panel.current) {
        const f = [toggle.current!, ...panel.current.querySelectorAll<HTMLElement>("a,button,select")];
        const i = f.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", onKey); };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header className={`hdr ${solid ? "is-solid" : ""} ${hidden && !open ? "is-hidden" : ""} ${open ? "is-open" : ""}`}>
      <div className="hdr-in">
        <a href="#inicio" className="logo" aria-label="Echo Digital — início">
          <PixelCross size={18} className="logo-x" />
          <span className="logo-w">echo</span>
          <span className="logo-d">digital</span>
        </a>
        <nav aria-label="Principal" className="nav-desk">
          <ul role="list">
            {NAV.map((n) => (
              <li key={n.href}>
                <a href={n.href} aria-current={active === n.href ? "location" : undefined}>
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="hdr-r">
          <FxControl />
          <a className="btn btn-primary btn-sm hdr-cta" href="#contato" onClick={() => track("primary_cta_click", { location: "header" })}>
            Começar um projeto
          </a>
          <button ref={toggle} type="button" className="burger" aria-expanded={open} aria-controls="menu-mobile" onClick={() => setOpen((o) => !o)}>
            <span className="sr-only">{open ? "Fechar menu" : "Abrir menu"}</span>
            <span className="burger-l" aria-hidden="true" />
            <span className="burger-l" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div id="menu-mobile" ref={panel} className="menu" hidden={!open}>
        <nav aria-label="Menu">
          <ul role="list">
            {NAV.map((n, i) => (
              <li key={n.href} style={{ "--i": i } as React.CSSProperties}>
                <a href={n.href} onClick={close}>
                  <span className="px menu-n">0{i + 1}</span>
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <a className="btn btn-lime btn-block" href="#contato" onClick={() => { close(); track("primary_cta_click", { location: "mobile-menu" }); }}>
          Começar um projeto
        </a>
      </div>
    </header>
  );
}
