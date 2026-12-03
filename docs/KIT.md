# Echo kit — API reference (v3 "editorial rail")

Read `docs/DESIGN.md` first (the contract). This file is the exact API of the foundation:
`app/globals.css` (tokens + utilities), `components/ui/*` (primitives), `components/motion/*` (motion).
There is no live showcase route: the `app/preview/*` pages used while building were removed at integration. Copy patterns from `components/sections/*`.

```tsx
import { Container, Grid, Col, Display, Picto, PictoBox, ArrowLink /* … */ } from "@/components/ui";
import { Reveal, FadeUp, Shuffle, CursorPreview /* … */ } from "@/components/motion";
import { cn } from "@/lib/cn";
```

Everything in `components/ui` can be imported from a **Server Component**. `Accordion*` and `Tabs*` are client
components (Radix) but are used from server files like any other. Function props (`onChange`, `onValueChange`…)
can only be passed from a client component — that is the only reason to add `"use client"` to a section.

---

## 1. Tokens and Tailwind classes (exact names)

Tailwind v4, theme in `app/globals.css`. **The default Tailwind palette, font sizes and font families are removed**:
`text-sm`, `text-xl`, `bg-white`, `text-black`, `bg-gray-100`, `font-serif` … do not exist. Use only what is below.
Spacing (`p-6`, `mt-10`, `gap-4`…), layout, flex/grid, `aspect-*`, arbitrary values (`mt-[2em]`) work as usual.
Breakpoint: **`md:` = 768px** is the only art-direction breakpoint (4 → 12 columns). `lg:`/`xl:` exist but are rarely needed.

### Colour

| Class | Value | Use |
|---|---|---|
| `bg-paper` `text-paper` `border-paper` | `#F5F5EA` | page |
| `bg-ink` `text-ink` `border-ink` | `#0A0A0A` | text, rules, media |
| `bg-lime` `text-lime` `border-lime` | `#C4E85B` | the only accent. **Never `text-lime` on paper.** |
| `text-ink-soft` | `#55554A` | small print on paper |
| `text-paper-soft` | paper @ 72% | small print on ink |
| **`text-soft`** | surface-aware | small print that is AA on whatever surface it is in — prefer this |

Surfaces (set background + text colour **and** flip `text-soft`, focus ring and `--surface`):

| Class | Use |
|---|---|
| `on-ink` | media blocks / dark stages (hero, console, lab stage, sports opener) |
| `on-lime` | the menu panel |
| `on-paper` | back to paper inside another surface |

Borders default to `currentColor`, so **a rule is just `border-t-2`** (or `border-b-2`, `border-y-2`). Aliases: `rule-t`, `rule-b`, `rule-l`, `rule-r`.

### Type

Two voices, one weight (400). Never bold display, never uppercase display. Use **one** size class per element.

| Class | What it sets | Size / line-height |
|---|---|---|
| `voice-mega` | display serif + mega size | `clamp(3.4rem, 9.5vw, 10.5rem)` / 0.95 |
| `voice-display` | display serif + display size | `clamp(2.5rem, 4.9vw, 4.7rem)` / 1.08 |
| `voice-ui` | grotesk + UI size | `clamp(1.25rem, 1.8vw, 1.75rem)` / 1.2 |
| `text-body` | size only (body is already grotesk) | `clamp(1rem, 1.15vw, 1.15rem)` / 1.45 |
| `text-small` | size only | `0.875rem` / 1.4 |
| `voice-mono` | Geist Mono, 12px caps | console / tiny technical labels only |

Size-only utilities also exist: `text-mega`, `text-display`, `text-ui` (size + line-height + tracking, no family).
Families: `font-display` (Instrument Serif), `font-sans` (Inter Tight), `font-mono` (Geist Mono).
Italic display: wrap in `<em>` or add `italic` (a real italic cut is loaded). Medium grotesk: `font-medium` (500) — small labels only.
Don't put `voice-*` and a different `text-*` size on the same element (order is not guaranteed); pick one.

### Layout

| Class | Value |
|---|---|
| `px-margin` (also `pl-margin`, `left-margin`, `-mx-margin`…) | page margin: 20px, 40px ≥768 (`var(--m)`) |
| `gap-gutter` / `gap-x-gutter` | 20px |
| `pt-section` / `py-section` / `mt-section` | section gap `clamp(5rem, 11vw, 13rem)` |
| `pt-section-half` etc. | half of it |
| `h-header` / `pt-header` / `top-header` | 64px |
| `grid-page` | `display:grid`, 4 cols → 12 cols at 768px, 20px column gap |
| `ease-echo` | `cubic-bezier(0.16,1,0.3,1)` for CSS transitions (`transition-transform duration-500 ease-echo`) |
| `tap` | `min-height:44px; min-width:44px` |

CSS variables available anywhere: `--m`, `--gutter`, `--gap-section`, `--header-h`, `--rule` (`2px solid currentColor`),
`--color-paper|ink|lime|ink-soft|paper-soft`, `--soft`, `--focus`, `--surface`.

### Grid recipe

```tsx
<Container>                      {/* page margins */}
  <Grid className="gap-y-10">    {/* 4 cols mobile, 12 cols ≥768 */}
    <Col md={4} mdStart={3}>…</Col>        {/* mobile: full width · desktop: cols 3–6  */}
    <Col md={6} mdStart={7}>…</Col>        {/* desktop: cols 7–12 (the "right half")   */}
    <Col span={3} start={2} md={5} mdStart={8}>…</Col> {/* mobile: cols 2–4 · desktop: cols 8–12 */}
  </Grid>
</Container>
```

Equivalent raw classes: `<div className="grid-page"><div className="col-span-4 md:col-span-6 md:col-start-7">…`.
`Col` props: `span` 1–4 (default 4), `start` 1–4, `md` 1–12 (default 12), `mdStart` 1–12, `as`, `className`.
Blocks start at col 1, 3 or 7 — rarely centred. Small captions float at odd offsets (`<Small className="md:col-start-3 …">`).

### Base behaviour you get for free

- Page is paper/ink/grotesk; `::selection` is lime; no radius on native controls.
- `:focus-visible` = 2px outline, offset 3px, ink on paper and lime inside `on-ink` (via `--focus`). Don't restyle focus.
- Skip link → `#conteudo` (the page's `<main id="conteudo">`); `scroll-padding-top` = header + 16px.
- `html[data-fx="static"]` (and `prefers-reduced-motion` without an explicit choice): all CSS animations/transitions are neutralised.

---

## 2. Layout primitives (`components/ui`)

### `Container`
`<Container as="div" className>` — `w-full px-margin`. No max-width.

### `Section`
`<Section id="projetos" gap="top" | "both" | "none" as="section">` — adds `pt-section` (and `pb-section` for `both`).

### `Grid`, `Col`
See the grid recipe. Both accept `as` and any HTML attributes.

### `Rule`
`<Rule />` 2px rule. `<Rule draw />` scales in from the left on enter (client `RuleDraw`). `className` for margins.

### `Surface`
`<Surface tone="ink" | "lime" | "paper" as className>` — a block with `on-ink` / `on-lime` / `on-paper`.

### `MediaBlock`
Hard rectangle, ink background, clipped, `on-ink` inside (text is paper, `text-soft` and focus flip automatically).

```tsx
<MediaBlock aspect="portrait" depixelate data-testid="lab-canvas">
  <canvas />   {/* direct canvas / img / video / svg children fill the block (cover) */}
</MediaBlock>
```
Props: `aspect`: `"portrait"` 4:5 (default) · `"landscape"` 3:2 · `"wide"` 16:9 · `"square"` · `"screen"` 100svh · `"none"`;
`depixelate`: `true` (pixel mode, see Depixelate) or `"blocks"`; `className`; any div attribute.
Other children are laid out normally (the block is `relative`): position overlays with `absolute`.

---

## 3. Type primitives

| Component | Renders | Notes |
|---|---|---|
| `<Display as="h2" size="display"｜"mega" reveal delay={0}>` | `voice-display` / `voice-mega` + `text-pretty` | `reveal` = line-by-line mask on enter. **Never `reveal` the hero H1.** Default tag `p`. Both voices carry `overflow-wrap: break-word` (a word wider than the line breaks instead of overflowing when the visitor widens text spacing); it cannot act inside `whitespace-nowrap`, so keep display words together with a no-break space (`{"\u00A0"}`) or wrap only the last letter + picto. |
| `<Lede as>` | `voice-ui` | ledes, big labels |
| `<Body as>` | `text-body max-w-[40em]` | paragraphs; `className="max-w-none"` to release |
| `<Small as>` | `text-small text-soft` | captions, small print |
| `<Label as>` | `voice-ui` | "Projetos em destaque"-style section label above a rule |
| `<Mono as="span">` | `voice-mono` | console text only |

All accept `as` (`div p span h1 h2 h3 h4 li blockquote figcaption`), `className`, `id`, `style` and any HTML/`data-*` attribute.

Statement with pictos (1–3 per statement, never in body text):

```tsx
<Display as="h2" reveal>
  <PictoBox cells={["INF", ["CRI", "NEG"]]} /> {INSTITUTIONAL.mission}
  <Picto name="arcs" sup />
</Display>
```

### `CountHeading`
```tsx
<CountHeading as="h2" id="projetos-titulo" count={10} countLabel="10 projetos">Projetos</CountHeading>
```
Display heading left, `(10)` right, same size. `count` optional. `as`: `h2 h3 h4 p`.

---

## 4. Pictos

### `Picto`
```tsx
<Picto name="pixel-cross" />           // inline, 0.74em tall, currentColor, aria-hidden
<Picto name="arcs" sup />              // superscript
<Picto name="arrow-right" className="h-[0.62em]" />   // resize with h-[…em]
<Picto name="ring" title="Em órbita" />               // gives it an accessible name
```
Names (`PictoName`, list in `PICTO_NAMES`): `pixel-cross` (brand mark) · `star4` · `ring` (segmented) · `arcs` (echo `)))`) ·
`waves` (crossing) · `burst` (pixel cross with rays, our asterisk) · `arrow-right` · `arrow-up-right` · `arrow-down` ·
`arrow-left` · `plus` · `minus` · `close` · `check`.
Monoline, stroke scales with the font size. Sits in a text line like a glyph; inside flex rows use `items-baseline`.

### `PictoBox`
Boxed micro-label; size is relative to the surrounding font (made for `voice-display` / `voice-mega` lines).

```tsx
<PictoBox>07</PictoBox>                          // [ 07 ]
<PictoBox cells={["SP", "BR"]} />                // [ SP | BR ]
<PictoBox cells={["INF", ["CRI", "NEG"]]} />     // [ INF | CRI / NEG ]
<PictoBox sup cells={[["ECHO", "OS"]]} />        // superscript, stacked
<PictoBox label="São Paulo, Brasil" cells={["SP", "BR"]} />  // spoken label; otherwise aria-hidden
```
Text is uppercased automatically. Keep cells to 2–6 characters. At `voice-ui` size it is tiny by design.

---

## 5. Links and CTA

Internal hashes/paths and external URLs all go through the same components (`href` decides: `#x`/`mailto:` → `<a>`,
`/path` → `next/link`, `http…` → new tab + rel + spoken "(abre em nova aba)"). `SmartLink` is exported for custom rows.

### `Cta` — the primary call to action (there are no buttons with a shape)
```tsx
<Cta href="#contato">{BRAND.primaryCta}</Cta>                 // link
<Cta href="#contato" tone="onInk">{BRAND.primaryCta}</Cta>    // on a dark media block
<Cta href="#contato" size="display">{BRAND.primaryCta}</Cta>  // display-serif size
<Cta type="submit" data-testid="contact-submit">Enviar briefing</Cta>  // no href → <button>
<Cta onClick={copy} arrow="arrow-down">Copiar briefing</Cta>  // arrow: PictoName | false
```
Large text + arrow + 2px underline; hover/focus fills lime from the underline and turns the text ink; label shuffles.
≥44px tall. `tone`: `"onPaper" | "onInk"` (omit to inherit the current colour — inside `on-ink` it already works).
Props: `size` `"ui"`(default)`|"display"`, `arrow`, `shuffle` (default true), `className`, plus `<a>`/`<button>` attributes
(`disabled`, `aria-busy`, `data-testid`…). The primary CTA label is always `BRAND.primaryCta`.

### `ArrowLink` — ruled row link
```tsx
<ArrowLink href="#solucoes">Soluções</ArrowLink>
<ArrowLink href={BRAND.instagram.digital.url} meta="Instagram" last>{BRAND.instagram.digital.handle}</ArrowLink>
```
2px rule on top, `voice-ui` label left, arrow far right (auto `arrow-up-right` for external). Hover: arrow slides, label shuffles.
Props: `arrow` (`arrow-right | arrow-up-right | arrow-down`), `meta` (soft text before the arrow), `last` (adds the closing bottom rule), `shuffle`, anchor attributes. Stack several directly; put `last` on the final one.

### `TextLink` — inline link
```tsx
<TextLink href="/privacidade">política de privacidade</TextLink>          // underlined, lime marker on hover
<TextLink href="#projetos" underline={false} block>Projetos</TextLink>    // nav style: plain, underlines on hover, 44px target
<TextLink href={url} arrow="arrow-up-right">@echodigital.br</TextLink>
```
Inherits size and colour. Props: `underline` (default true), `block` (44px hit area for standalone links), `arrow`, `shuffle`.

---

## 6. Lists

### Feature rows — `FeatureList`, `FeatureRow`
```tsx
<Label className="pb-[0.5em]">Projetos em destaque</Label>
<FeatureList>
  {items.map((c, i) => (
    <FeatureRow key={c.id} href={`#${c.id}`} preview={i} data-testid="work-row">{c.title}</FeatureRow>
  ))}
  <FeatureRow href="#projetos"><Picto name="burst" sup />Todos os projetos<Picto name="burst" sup /></FeatureRow>
</FeatureList>
```
`FeatureList` = `<ul>` with the closing rule. `FeatureRow` = `<li>`: one giant centred `voice-mega` name between rules, wraps on
mobile, italic on hover/focus. Props: `href?`, `sup?` (node after the name, e.g. `<PictoBox sup>02</PictoBox>`),
`preview?` (key for `CursorPreview`), `innerClassName` (e.g. `"text-left"`), `className`, `<li>` attributes (`data-testid`…).

### Index rows — `IndexList`, `IndexRow`, `IndexItem`
```tsx
<IndexList>
  <IndexRow label="Verticais" labelAs="h3" aside="Sete frentes, um sistema.">
    {VERTICALS.map((v) => (
      <IndexItem key={v.id} href={`#${v.id}`} meta={v.number}>{v.name}</IndexItem>
    ))}
  </IndexRow>
  <IndexRow label="Instagram">
    <IndexItem href={url} arrow="arrow-up-right">@echodigital.br</IndexItem>
    <IndexItem>Texto sem link</IndexItem>
  </IndexRow>
</IndexList>
```
Row = 2px rule, label in cols 1–5 (`voice-ui`), items in cols 7–12, each item its own ruled row. Mobile: label above, items
indented one column. `IndexRow` props: `label`, `labelAs` (`h2 h3 h4 p`, default `h3`), `aside`, `id`, `className`.
`IndexItem` props: `href?` (whole row becomes a shuffling link), `meta?` (soft, right), `arrow?`, `<li>` attributes.
`IndexList` draws the closing rule; it accepts div attributes.

For a one-off ruled list inside a column, plain markup is fine:
`<ul className="voice-ui"><li className="border-t-2 py-[0.34em] last:border-b-2">…</li></ul>`.

---

## 7. Forms

Grammar: every field is a ruled row — 2px rule on top, small medium label, control in `voice-ui` with no box.
`FieldGroup` closes the stack with the bottom rule. All fields wire `label`/`id`/`aria-invalid`/`aria-describedby` themselves.

```tsx
<form data-testid="contact-form" noValidate onSubmit={…}>
  <RadioRows legend="Quem é você nesse projeto?" name="audience" value={lead.audience}
             onValueChange={(v) => set("audience", v)} error={errors.audience}
             options={AUDIENCES.map((a) => ({ value: a.id, label: a.formLabel, hint: a.hint }))} />
  <FieldGroup>
    <Input label="Nome" name="name" autoComplete="name" value={lead.name}
           onChange={(e) => set("name", e.target.value)} error={errors.name} />
    <Input label="WhatsApp" name="whatsapp" type="tel" optional hint="Com DDD." />
    <Select label="Objetivo principal" name="goal" placeholder="Selecione" options={GOALS} error={errors.goal} />
    <Textarea label="Mensagem" name="message" maxLength={2000} />
  </FieldGroup>
  <CheckRows legend="Verticais de interesse" name="verticals" values={lead.verticals}
             onValuesChange={(v) => set("verticals", v)} options={VERTICALS.map((v) => ({ value: v.id, label: v.name }))} />
  <Checkbox name="consent" checked={lead.consent} onChange={(e) => set("consent", e.target.checked)} error={errors.consent}>
    Concordo… <TextLink href="/privacidade">política de privacidade</TextLink>.
  </Checkbox>
  <Cta type="submit" data-testid="contact-submit">Enviar briefing</Cta>
</form>
```

Common field props (`Input`, `Textarea`, `Select`): `label` (required), `hint?`, `error?` (string/node → renders `FieldError`,
sets `aria-invalid`), `optional?` (appends "(opcional)"), `layout?: "stack" | "row"` (`row` = label in the left half, control in
the right half from 768px — for full-width forms), `wrapClassName?` (outer row), `className` (the control), `id?` (auto otherwise),
`ref?`, plus every native attribute (`value`, `defaultValue`, `onChange`, `data-testid`, `data-field`, `inputMode`…).
The error element id is `` `${id}-error` ``, the hint `` `${id}-hint` ``.

- `Input` — native `<input>`.
- `Textarea` — grows with content, `rows` default 3.
- `Select` — native `<select>` with an arrow picto. `options`: `string[]` or `{ value, label, disabled? }[]`; `placeholder` adds an empty first option; or pass `<option>` children.
- `Checkbox` — single box (consent). `children` is the label. Checked = lime fill + ink tick. `error?`.
- `RadioRows` — `<fieldset>` of ruled rows with native radios. Props: `legend`, `legendHidden?`, `name`, `options: { value, label, hint?, disabled?, testId? }[]`, `value?` + `onValueChange?` (controlled) or `defaultValue?`, `required?`, `error?`, `hint?`, `columns?: 1 | 2`, `id?`, `className?`. Chosen row indents, marker fills lime.
- `CheckRows` — same with checkboxes: `values?` + `onValuesChange?` or `defaultValues?`.
- `FieldGroup` — `<div className="border-b-2">`; with `legend` it renders a `<fieldset>`.
- `FieldError` — `<FieldError id data-testid="lab-error" role="alert">mensagem</FieldError>`; burst picto + medium small text; renders nothing when empty. There is no red in this palette — errors are ink.

Uncontrolled use (`defaultValue`, `name`) works in Server Components; anything with handlers needs a client component.

---

## 8. Accordion and Tabs (Radix)

### `Accordion`, `AccordionItem`
```tsx
<Accordion type="single" collapsible>
  {FAQ.map((f, i) => (
    <AccordionItem key={f.q} value={`faq-${i}`} title={f.q} forceMount data-testid="faq-item">{f.a}</AccordionItem>
  ))}
</Accordion>
```
`Accordion` takes Radix Root props (`type="single" collapsible` | `type="multiple"`, `defaultValue`, `value`, `onValueChange`) and draws the closing rule.
`AccordionItem` props: `value`, `title` (trigger, `voice-ui`), `meta?`, `headingAs?` (`h2 h3 h4`, default `h3`), `children`,
`contentClassName?` (default `text-body max-w-[40em]`), `forceMount?`, `disabled?`, `className?`, `data-testid?`.
**Use `forceMount` for essential text** (FAQ answers): the panel stays in the server HTML and is `display:none` while closed
(no closing animation). Without it, closed panels are not in the DOM. Trigger: plus rotates to a cross; ≥44px.

### `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`
```tsx
<Tabs defaultValue="a">            {/* orientation="vertical" → triggers become ruled rows */}
  <TabsList aria-label="Etapas">
    <TabsTrigger value="a" data-testid="os-tab">Briefing</TabsTrigger>
    <TabsTrigger value="b" data-testid="os-tab">Casting</TabsTrigger>
  </TabsList>
  <TabsContent value="a" forceMount data-testid="os-panel">…</TabsContent>
  <TabsContent value="b" forceMount data-testid="os-panel">…</TabsContent>
</Tabs>
```
Thin styled wrappers over Radix Tabs (same props, incl. `value`/`onValueChange`, `activationMode`). Idle triggers are soft,
the active one is full colour with a lime square marker; horizontal list sits on a 2px rule and wraps on mobile.
`TabsContent` with `forceMount` keeps inactive panels in the HTML (hidden via `data-[state=inactive]:hidden`).

---

## 9. Motion (`components/motion`)

Rules (DESIGN.md §4): `html[data-fx]` is `auto | full | lite | static`.
- **static**: nothing here animates; content is exactly the server HTML. **lite**: reveals still run, but no Lenis and no cursor preview.
- Hidden initial states are applied **by JS at runtime**, only to elements below the fold. Elements already on screen at load are
  left alone (`onLoad="skip"`, the default) — so the LCP is never delayed. Don't hide things in CSS.
- Durations 0.6–1.0s, `expo.out`. Nothing bounces. `gsap.defaults` is already `{ ease: "expo.out", duration: 0.9 }`.
- Import gsap **only** from `@/components/motion` (`gsap`, `SplitText`, `useGSAP`, `EASE`, `DUR`) — plugins are registered once there.
- Clean up with `useGSAP` (scoped) in your own client components; check `useIsStatic()` / `fxIsStatic()` before starting anything.

### Hooks
```ts
useFx(): "auto" | "full" | "lite" | "static"   // re-renders when the visitor changes it; "auto" on the server
useIsStatic(): boolean
useFinePointer(): boolean                       // hover + fine pointer
useRichFx(): boolean                            // auto/full AND fine pointer (Lenis, cursor preview)
fxIsStatic(): boolean; fxIsRich(): boolean      // imperative, for handlers/effects
useScrollControl(): { stop(); start(); scrollTo(target, opts?); lenis() }
useEnter(ref, setup, { onLoad?, margin? })      // "enter once" lifecycle used by all reveals (see source);
                                                // also plays on focusin, and restores everything on beforeprint
```
`lib/fx.ts` still exports `getFx`, `getFxPref`, `setFx`, `onFx`, `initialTier`, `downgrade`, `FxMode`, `Tier` for the engines and FxControl.
`html[data-fx]` is the RESOLVED mode every motion component reads; `html[data-fx-pref]` is what the visitor chose (they differ only for
"auto" under `prefers-reduced-motion`, which resolves to `static` — both in the boot script and in `setFx`).

### `SmoothScroll` (already mounted in `app/layout.tsx` — do not mount again)
Lenis driven by gsap's ticker (no ScrollTrigger: entrances use `IntersectionObserver` through `useEnter`). Active only when `useRichFx()`; touch, lite and static scroll natively.
Deep links on load (`/#contato`) are re-landed under the header while the page settles, until the visitor scrolls — through Lenis when it is active, with an instant `window.scrollTo` on the native path (touch, lite, static).
Anchor links (`<a href="#contato">`) work in every mode and land below the fixed header (`scroll-padding-top`).
Menu dialog: call `useScrollControl().stop()` on open and `.start()` on close (no-op without Lenis; Radix Dialog locks native scroll itself),
and put `data-lenis-prevent` on any scrollable element inside the dialog. Programmatic: `scrollTo("#contato")`, `scrollTo(0, { immediate: true })`.

### `Reveal` — display text, line by line
```tsx
<Reveal as="h2" className="voice-display" delay={0.1} stagger={0.09}>…text with <Picto/>…</Reveal>
// or simply <Display reveal>…</Display>
```
SplitText lines + mask + translateY on enter; the original DOM is restored when it finishes. Text stays real HTML.
Props: `as` (`div p span h1 h2 h3 h4 li blockquote figcaption`), `className`, `style`, `id`, `delay`, `stagger`, `onLoad` (`"skip"` | `"play"`), `margin`.
Never on the hero H1. Pictos and PictoBoxes inside are kept whole.

### `FadeUp` — blocks
`<FadeUp as="div" y={28} delay={0} stagger={0.08}>…</FadeUp>` — translateY + opacity on enter. `stagger` animates the direct
children one after another (lists). For paragraphs, lists, captions, form blocks — not display text.

### `RuleDraw`
`<RuleDraw className="mt-6" delay={0} />` — 2px rule scaling in from the left (same as `<Rule draw />`). Decorative.
For rows whose rule is a `border-t-2`, keep the border (it is the real structure); use `RuleDraw` for standalone rules.

### `Shuffle`
```tsx
<a href="#x"><Shuffle>Projetos</Shuffle></a>
<span data-shuffle-trigger tabIndex={0}><Shuffle>{BRAND.closing}</Shuffle></span>
```
Shuffles its own letters and settles back to the exact string when the nearest `a`, `button` or `[data-shuffle-trigger]` ancestor is
hovered (mouse) or keyboard-focused. `children` must be a **plain string**. Screen readers get the real text throughout.
Already built into `ArrowLink`, `TextLink`, `Cta`, `IndexItem` (when their children are a string) — don't nest another one.

### `Marquee` (CSS only, Server Component)
```tsx
<div className="border-y-2"><Marquee className="voice-ui" duration={32} gap="1.2em">
  {items.map((t) => <span key={t} className="inline-flex items-center gap-[1.2em]">{t} <Picto name="pixel-cross" className="h-[0.5em]" /></span>)}
</Marquee></div>
```
Props: `duration` (s per loop, default 32), `reverse`, `gap` (CSS length), `className`. Content is duplicated once (`aria-hidden`).
Pauses on hover/focus; does not move in static mode. Keep essential copy elsewhere too.

### `CursorPreview`
```tsx
<CursorPreview previews={cases.map((c) => <CaseArt key={c.id} id={c.id} />)}>
  <FeatureList>{cases.map((c, i) => <FeatureRow key={c.id} preview={i} href="…">{c.title}</FeatureRow>)}</FeatureList>
</CursorPreview>
```
A portrait ink rectangle follows the pointer over rows marked `data-preview="<key>"` (`FeatureRow preview`). `previews` is an array
(keys = indexes) or an object. Rendered only on desktop fine pointers with fx auto/full — never in the server HTML, never for touch,
lite or static. Decorative (`aria-hidden`). `boxClassName` overrides size/aspect (default `aspect-[4/5] w-[clamp(200px,21vw,380px)]`).
Keep previews cheap (SVG or one static canvas frame).

### `Depixelate`
```tsx
<Depixelate><MediaBlock aspect="landscape"><img src="…" alt="" /></MediaBlock></Depixelate>
<MediaBlock depixelate>…canvas…</MediaBlock>          // shorthand
<MediaBlock depixelate="blocks">…svg / DOM…</MediaBlock>
```
On enter the media resolves from coarse pixels to sharp (~1s), via an overlay canvas created at runtime.
`mode="auto"` samples the first `canvas` / `img` / `video` inside (live canvases keep animating underneath); if it cannot be sampled
(WebGL without `preserveDrawingBuffer`, SVG without intrinsic size, nothing found) it falls back to `mode="blocks"`: surface-coloured
blocks dissolve away in steps — works over any children. Props: `mode`, `duration`, `columns` (coarsest level, default 10),
`color` (block colour, defaults to the surface behind), `onLoad`, `margin`, div attributes. Static mode / no JS: sharp media.
Media already on screen at load is not animated unless `onLoad="play"` (expect a brief flash; avoid on the hero).

---

## 10. Do / don't

**Do**
- Build with rules + grid + type only. Lots of empty paper: `pt-section` between chapters, `mt-[2em]`–`mt-[2.4em]` inside.
- Put text at `voice-ui` far more often than feels normal (labels, list items, links, ledes). `text-small` is for small print only.
- Put 1–3 pictos **inside** each display statement (start, after a word, superscript at the end).
- Keep all essential text in server HTML; use `forceMount` on accordion/tab panels that hold it.
- Use `text-soft` for secondary text; it is AA on paper, ink and lime.
- Keep `data-testid`s from DESIGN.md §4 — layout, type, link, list, media, accordion, tabs and motion wrappers forward `data-*`/HTML attributes to their root; `Input`/`Select`/`Textarea`/`Checkbox` forward them to the native control; choice rows take `options[].testId` (on the input). `CountHeading`, `IndexRow`, `RadioRows`, `CheckRows`, `FieldGroup` do not forward — wrap them if you need a hook.

**Don't**
- No cards, boxes around content, shadows, `rounded-*`, gradients, pills, glass, background tints, icon libraries, emoji.
- No bold or uppercase display text; no font sizes outside the scale; no colours outside the palette; no `text-lime` on paper.
- No themed dark sections: `on-ink` is for media rectangles/stages only.
- No new GSAP registration, no second Lenis, no scroll hijacking, no long pins, no hidden-by-CSS initial states.
- Don't animate or delay the hero H1. Don't wrap interactive elements in `Reveal` line splits.
- Don't edit `app/globals.css`, `app/layout.tsx`, `components/ui/*`, `components/motion/*` — build locally and report what was missing.
