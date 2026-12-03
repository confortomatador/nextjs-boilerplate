# Echo Digital — Design contract (v3, "editorial rail")

The site is redesigned in the **design grammar of locomotive.ca** (studied live, Dec 2026), translated to the Echo Digital brand.
We borrow the *grammar* — never their fonts, pictograms, copy, images or code.

Reference captures (desktop `d-00…08`, mobile `m-00…07`) live outside the repo at
`/tmp/claude-0/-home-user/b116ace5-c20d-5d2a-8e89-177aa91ce456/scratchpad/ref/loco/`. Read them before designing.

## 1. The grammar (what makes the reference look the way it does)

1. **Paper, ink, hairlines.** One paper colour, one ink colour, `2px` solid ink rules. No cards, no shadows, no rounded corners, no gradients, no pills, no glass. Structure comes from rules and the grid only.
2. **Two type voices, one weight.**
   - *Display*: a condensed, light, high-contrast **serif**, set huge (≈70px desktop for statements, up to ≈7.6vw for list rows), line-height ≈1.1, weight 400, sentence case, never bold, never uppercase.
   - *Text/UI*: a neutral **grotesk** at a surprisingly large size (≈26px desktop for nav, labels, links, list items, body lede; 15–17px only for small print), weight 400, line-height ≈1.2, tight but not negative tracking.
3. **Pictos in the text.** Small monoline pictograms and boxed micro-labels sit *inline* inside display text (start of a statement, after a word, as superscript). They are part of the typography, not decoration around it.
4. **Ruled lists everywhere.** Content is rows separated by 2px rules:
   - *Feature rows*: one giant centred serif name per row (featured work).
   - *Index rows*: label in the left half, items in the right half (cols 7–12), each item its own ruled row.
   - *Arrow links*: `Label ……… →` with a 2px rule on top, arrow at the far right.
   - *Counted headings*: display heading left, `(13)` count right, same size.
5. **A 12-column grid, used asymmetrically.** 40px page margin (20px mobile), 20px gutter. Blocks start at col 1, col 3, col 7 — rarely centred except feature rows. Small captions float at odd column offsets around media ("Seven Years" above, "Running" left, "2018-2024" right).
6. **Media is a hard rectangle.** Full-bleed hero media (100svh) with the H1 at the **bottom-left**; elsewhere media blocks are plain rectangles on the grid (portrait 4:5 or landscape), no radius, no border.
7. **Minimal fixed header**, 64px, no background, `mix-blend-mode: difference` so it inverts over media: wordmark® left · a picto · nav as one comma-separated line starting at col 7 · single CTA text link far right. Mobile: wordmark + `Menu`; menu is a full-screen solid colour panel with display-serif links.
8. **Footer as an index**: three ruled columns (Menu / Social / External) in grotesk 26px, then a giant display-serif signature block mixing words and pictos, `©year` bottom-right.
9. **Generous vertical rhythm**: sections separated by 150–250px desktop (80–140 mobile). Lots of empty paper.
10. **Motion**: Lenis smooth scroll; display text reveals line-by-line (mask + translateY) when entering view; link/nav text **shuffles** (scramble) on hover; media **de-pixelates** into view; a floating preview follows the cursor over feature rows; rules draw in from the left. Nothing bounces, nothing fades slowly — durations 0.6–1.0s, `expo.out`-like easing.

## 2. Echo translation

| Token | Value | Use |
|---|---|---|
| `--color-paper` | `#F5F5EA` | page background (brand off-white) |
| `--color-ink` | `#0A0A0A` | text, rules, media blocks |
| `--color-lime` | `#C4E85B` | the **only** accent: menu panel, selection, active/hover marks, focus ring on ink, hero type over media |
| `--color-ink-soft` | `#55554A` | small print on paper (≥4.5:1) |
| `--color-paper-soft` | `rgb(245 245 234 / 0.72)` | small print on ink |

Dark surfaces are **media**, not themed sections: the hero (Resonance Engine canvas), the Echo OS console, the Signal Lab stage, the Sports chapter opener. Everything else is paper.

Fonts (Google, OFL, via `next/font`): **Instrument Serif** 400 (+italic) → `--font-display` (it was the old Echo site's serif); **Inter Tight** 400/500 → `--font-sans`; **Geist Mono** 400 → `--font-mono` (console / tiny technical labels only). No other fonts. No bold display.

Type scale (fluid, defined once as Tailwind theme tokens / utilities):
- `text-mega` `clamp(3.4rem, 9.5vw, 10.5rem)` / 0.95 — feature rows, footer signature
- `text-display` `clamp(2.5rem, 4.9vw, 4.7rem)` / 1.08 — statements, section headings
- `text-ui` `clamp(1.25rem, 1.8vw, 1.75rem)` / 1.2 — nav, labels, links, list items, lede
- `text-body` `clamp(1rem, 1.15vw, 1.15rem)` / 1.45 — paragraphs
- `text-small` `0.875rem` / 1.4 — small print, captions

Layout tokens: page margin `--m` = 20px mobile → 40px ≥768; gutter 20px; 12 cols ≥768, 4 cols below; section gap `--gap-section` = `clamp(5rem, 11vw, 13rem)`; header height 64px; rule = `2px solid currentColor`.

**Echo pictos** (our own, inline SVG, `1em` tall, `currentColor`, stroke 1.5 on a 24 grid): pixel-cross `✚` (brand mark), four-point star, segmented ring, echo-arcs `)))`, crossing-waves, arrow `→`/`↗`/`↓`, and **boxed micro-labels** (`<PictoBox>`): a 2px-ruled box with tiny caps grotesk 500, optionally split in cells, e.g. `[ INF | CRI / NEG ]`, `[ 07 ]`, `[ SP · BR ]`. Use 1–3 pictos per display statement, never in body text.

## 3. Stack

- **Tailwind CSS v4** (`@import "tailwindcss"` + `@theme` in `app/globals.css`). Utility classes in components; no CSS modules; `globals.css` holds only theme tokens, base, and a few motion/utility classes.
- **Radix UI primitives** for behaviour: `@radix-ui/react-dialog` (menu), `react-accordion` (FAQ, mobile lists), `react-tabs`, `react-visually-hidden`. Styled with Tailwind. Helpers: `clsx` + `tailwind-merge` (`cn`), `class-variance-authority`.
- **GSAP 3** (`gsap`, `@gsap/react` `useGSAP`, `ScrollTrigger`, `SplitText`) for reveals, shuffles, cursor-follow; **Lenis** for smooth scrolling (synced to ScrollTrigger).
- Next.js 16 App Router, Server Components by default; client islands only where needed. Read `node_modules/next/dist/docs/` before using a Next API you are unsure about.

## 4. Non-negotiables carried over

- All copy is Brazilian Portuguese and comes from `lib/brand.ts`, `lib/content.ts`, `lib/verticals.ts`, `lib/cases.ts`. **Do not invent** clients, results, team, addresses, contacts. Mission/vision/values are verbatim. Handles exact. Primary CTA label is always `Começar um projeto`.
- Eight chapters in order: 01 The Signal · 02 Echo in Action · 03 The Constellation · 04 Creator Economy · 05 Echo Sports · 06 Our Frequency · 07 Signal Lab · 08 The Next Echo.
- Every essential text is real HTML (readable with JS off). One `<h1>`. Logical heading order. Landmarks. Skip link. Visible focus (2px lime outline on ink, 2px ink outline on paper, offset 3px). Touch targets ≥44px. WCAG 2.2 AA contrast — lime is **never** text on paper.
- **Motion safety**: `html[data-fx="static"]` (set before paint for `prefers-reduced-motion` or by the visitor) ⇒ no Lenis, no GSAP tweens, no shuffles, canvases draw one static frame; content must be fully visible with no animation having run. `data-fx="lite"` ⇒ no Lenis, no cursor preview, reduced engine. Never hijack scroll, never pin for long, never hide content behind an animation that needs JS: initial hidden states are applied **by JS at runtime**, not in CSS.
- No horizontal overflow from 320px to 2560px. Mobile is art-directed, not shrunk: 4-col grid, feature rows wrap, index rows stack (label above items), header shows `Menu`.
- LCP element (hero H1) is never hidden or delayed by animation. Don't animate `clip-path`/opacity on it at load.
- `data-testid`s (stable, used by `scripts/qa-functional.cjs`): `hero`, `signal-button`, `site-menu-toggle`, `site-menu`, `work-row` (×10), `work-mode-editorial`, `work-mode-graph`, `graph-participant`, `graph-output`, `vertical-trigger` (×7), `vertical-panel`, `vertical-cta`, `os-tab`, `os-panel`, `lab-input`, `lab-submit`, `lab-error`, `lab-params`, `lab-canvas`, `contact-form`, `contact-next`, `contact-submit`, `contact-fallback`, `briefing-output`, `faq-item`.

## 5. File ownership map

```
app/globals.css, app/layout.tsx, postcss.config.mjs      foundation
lib/cn.ts                                                foundation
components/ui/*        Container, Grid helpers, Rule, ArrowLink, CountHeading, Display, Picto, PictoBox, TextLink, Field/Input/Select/Textarea, Accordion, Tabs
components/motion/*    SmoothScroll, Reveal (SplitText lines), Shuffle, RuleDraw, Marquee, CursorPreview, Depixelate, fx hooks
components/site/*      Header (+ menu dialog), Footer, FxControl
components/sections/*  one file per section (default export, no props)
components/engine/*    ResonanceEngine, SignalLabCanvas, Constellation, CaseArt (generative pieces, restyled)
lib/connectors/*       form connectors (server-only)
app/api/contact/route.ts
app/preview/<name>/page.tsx   dev-only preview routes used while building (deleted at integration)
```

Section components (default exports, no props), composed by `app/page.tsx` in this order:
`Hero`, `Intro`, `Work`, `Services`, `Creator`, `Sports`, `Frequency`, `Lab`, `Contact`, `Faq` — plus `Header` and `Footer` from `components/site`.
