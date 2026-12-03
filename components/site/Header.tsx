"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { BRAND, NAV } from "@/lib/brand";
import { track } from "@/lib/track";
import { cn } from "@/lib/cn";
import { Cta, Picto, SmartLink } from "@/components/ui";
import { Shuffle, fxIsStatic, gsap, useGSAP, useScrollControl } from "@/components/motion";

/** Desktop line: "Projetos, Soluções, Sports, Sobre". */
const LINE = [
  { href: "#projetos", label: "Projetos" },
  { href: "#solucoes", label: "Soluções" },
  { href: "#sports", label: "Sports" },
  { href: "#sobre", label: "Sobre" },
] as const;

const SOCIAL = [BRAND.instagram.digital, BRAND.instagram.sports] as const;

const DESKTOP = "(min-width: 64rem)";

/** Hash of the section currently crossing the middle of the viewport. */
function useActiveSection() {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const els = NAV.map((n) => document.getElementById(n.href.slice(1))).filter((el): el is HTMLElement => !!el);
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(`#${e.target.id}`);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return active;
}

function Wordmark({ onClick, className }: { onClick?: (e: MouseEvent<HTMLAnchorElement>) => void; className?: string }) {
  return (
    <a href="#inicio" onClick={onClick} className={cn("inline-flex min-h-11 items-center whitespace-nowrap", className)}>
      <span className="sr-only">{BRAND.name} — início</span>
      <span aria-hidden="true">
        {BRAND.name}
        <span className="relative -top-[0.36em] ml-[0.05em] text-[0.62em]">®</span>
      </span>
    </a>
  );
}

/** Links rise line by line when the panel opens (never in static mode; hidden state is set by JS). */
function MenuBody({ go, active }: { go: (href: string) => (e: MouseEvent<HTMLAnchorElement>) => void; active: string | null }) {
  const scope = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (fxIsStatic()) return;
      gsap.from("[data-menu-line]", { yPercent: 108, duration: 0.8, stagger: 0.05 });
      gsap.from("[data-menu-aside]", { y: 20, opacity: 0, duration: 0.7, delay: 0.3, stagger: 0.06 });
    },
    { scope },
  );
  return (
    <div ref={scope} className="flex flex-1 flex-col justify-between gap-y-14 px-margin pb-[max(var(--m),env(safe-area-inset-bottom))] pt-8">
      <nav aria-label="Menu">
        <ul className="border-b-2">
          {NAV.map((n) => (
            <li key={n.href} className="border-t-2">
              <a
                href={n.href}
                onClick={go(n.href)}
                aria-current={active === n.href ? "location" : undefined}
                className="voice-mega block overflow-hidden pb-[0.14em] pt-[0.08em] hover:italic focus-visible:italic aria-[current]:italic"
              >
                <span data-menu-line="" className="block">
                  {n.label}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="grid-page voice-ui gap-y-10">
        <div data-menu-aside="" className="col-span-4 md:col-span-6">
          <h2 className="border-b-2 pb-[0.3em]">Social</h2>
          <ul className="pt-[0.3em]">
            {SOCIAL.map((s) => (
              <li key={s.handle}>
                <SmartLink
                  href={s.url}
                  className="inline-flex min-h-11 items-baseline gap-[0.35em] py-[0.3em] decoration-2 underline-offset-[0.2em] hover:underline focus-visible:underline"
                >
                  <span className="sr-only">Instagram </span>
                  {s.handle}
                  <Picto name="arrow-up-right" className="h-[0.62em]" />
                </SmartLink>
              </li>
            ))}
          </ul>
        </div>
        <div data-menu-aside="" className="col-span-4 md:col-span-6 md:self-end md:justify-self-end">
          <Cta href="#contato" onClick={go("#contato")} data-track-cta="menu">
            {BRAND.primaryCta}
          </Cta>
        </div>
      </div>
    </div>
  );
}

/**
 * Fixed 64px header, no background, `mix-blend-mode: difference` (paper text inverts to ink over paper and
 * stays light over ink media). Below 1024px: wordmark + "Menu", which opens a full-screen lime dialog
 * rendered in a portal, outside the blended layer.
 *
 * Also wires one delegated listener: any element with `data-track-cta="<location>"` reports
 * `primary_cta_click` — Server Components can track the primary CTA without a client wrapper.
 */
export default function Header() {
  const [open, setOpen] = useState(false);
  const active = useActiveSection();
  const scroll = useScrollControl();
  const pending = useRef<string | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  // Freeze Lenis while the dialog is open (Radix locks native scrolling itself).
  useEffect(() => {
    if (!open) return;
    scroll.stop();
    return () => scroll.start();
  }, [open, scroll]);

  // The dialog only exists below 1024px.
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP);
    const onChange = () => {
      if (mq.matches) setOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const onClick = (e: globalThis.MouseEvent) => {
      const el = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-track-cta]") : null;
      if (el) track("primary_cta_click", { location: el.dataset.trackCta || "unknown" });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  /** Menu links: close first, then travel to the section once the scroll lock is released. */
  const go = (href: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    pending.current = href;
    setOpen(false);
  };

  /**
   * After the dialog closes. A plain dismiss lets Radix return focus to "Menu". After a link, focus
   * moves to the target section instead, so the next Tab continues from there and not from the hero.
   */
  const afterClose = (e: Event) => {
    const href = pending.current;
    pending.current = null;
    if (!href) return;
    const target = document.querySelector<HTMLElement>(href);
    if (!target) return;
    e.preventDefault();
    requestAnimationFrame(() => {
      window.history.pushState(null, "", href);
      if (!target.hasAttribute("tabindex")) {
        target.setAttribute("tabindex", "-1");
        target.setAttribute("data-focus-target", "");
      }
      target.focus({ preventScroll: true });
      scroll.scrollTo(href);
    });
  };

  const line = "decoration-2 underline-offset-[0.2em] hover:underline focus-visible:underline aria-[current]:underline";

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 h-header text-paper mix-blend-difference [--focus:var(--color-paper)]">
        <div className="grid-page voice-ui h-full items-center px-margin *:pointer-events-auto">
          <div className="col-span-3 flex items-center gap-[1.1em] md:col-span-6 lg:contents">
            <Wordmark className="lg:col-span-2 lg:justify-self-start" />
            <Picto name="arcs" className="h-[0.8em] lg:col-start-3" />
          </div>

          {/* The row may wrap (never clip) when the visitor overrides text spacing — WCAG 1.4.12. */}
          <div className="col-span-7 col-start-6 hidden min-w-0 items-center justify-between gap-gutter lg:flex xl:col-span-6 xl:col-start-7">
            <nav aria-label="Principal" className="min-w-0">
              <ul className="flex flex-wrap leading-tight">
                {LINE.map((n, i) => (
                  <li key={n.href} className="flex items-center whitespace-nowrap">
                    <a
                      href={n.href}
                      aria-current={active === n.href ? "location" : undefined}
                      className={cn("inline-flex min-h-11 items-center", line)}
                    >
                      <Shuffle>{n.label}</Shuffle>
                    </a>
                    {i < LINE.length - 1 ? <span aria-hidden="true">,&nbsp;</span> : null}
                  </li>
                ))}
              </ul>
            </nav>
            <a
              href="#contato"
              data-track-cta="header"
              className="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap decoration-2 underline-offset-[0.2em] hover:underline focus-visible:underline"
            >
              <Shuffle>{BRAND.primaryCta}</Shuffle>
            </a>
          </div>

          <Dialog.Trigger asChild>
            <button
              type="button"
              data-testid="site-menu-toggle"
              className={cn("col-start-4 -mr-2 inline-flex min-h-11 items-center justify-self-end px-2 md:col-start-12 lg:hidden", line)}
            >
              Menu
            </button>
          </Dialog.Trigger>
        </div>
      </header>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-lime lg:hidden" />
        <Dialog.Content
          data-testid="site-menu"
          data-lenis-prevent=""
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            closeBtn.current?.focus();
          }}
          onCloseAutoFocus={afterClose}
          className="on-lime fixed inset-0 z-[81] flex flex-col overflow-y-auto overscroll-contain outline-none lg:hidden"
        >
          <Dialog.Title className="sr-only">Menu</Dialog.Title>
          <div className="grid-page voice-ui sticky top-0 z-10 h-header shrink-0 items-center bg-lime px-margin">
            <div className="col-span-3 flex items-center gap-[1.1em] md:col-span-6">
              <Wordmark onClick={go("#inicio")} />
              <Picto name="arcs" className="h-[0.8em]" />
            </div>
            <Dialog.Close asChild>
              <button
                ref={closeBtn}
                type="button"
                className={cn("col-start-4 -mr-2 inline-flex min-h-11 items-center justify-self-end px-2 md:col-start-12", line)}
              >
                Fechar
              </button>
            </Dialog.Close>
          </div>
          <MenuBody go={go} active={active} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
