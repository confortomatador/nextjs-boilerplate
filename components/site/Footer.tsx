import type { ReactNode } from "react";
import { BRAND, NAV } from "@/lib/brand";
import { cn } from "@/lib/cn";
import { Container, Cta, Grid, Picto, PictoBox, SmartLink, TextLink } from "@/components/ui";
import FxControl from "./FxControl";

const PILLARS = ["Influência", "Conexão", "Tecnologia", "Impacto"] as const;
const PILLAR_PICTOS = ["star4", "ring", "waves"] as const;

/** Column of the index: label on a 2px rule, tight list below. */
function IndexCol({ title, className, children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("min-w-0", className)}>
      <h2 className="voice-ui border-b-2 pb-[0.3em]">{title}</h2>
      <div className="voice-ui pt-[0.5em]">{children}</div>
    </div>
  );
}

function Item({ href, children, arrow }: { href: string; children: string; arrow?: boolean }) {
  return (
    <li>
      <TextLink
        href={href}
        underline={false}
        arrow={arrow ? "arrow-up-right" : undefined}
        className={cn("min-h-11 py-[0.03em] pointer-fine:min-h-0", !arrow && "inline-flex items-center")}
      >
        {children}
      </TextLink>
    </li>
  );
}

const sigLink =
  "decoration-[0.04em] underline-offset-[0.12em] hover:italic hover:underline focus-visible:italic focus-visible:underline";

/**
 * Footer as an index: three ruled columns (Menu / Social / Experiência), the tagline with the primary CTA,
 * then the display-serif signature mixing brand strings and Echo pictos. Server Component.
 * CTA clicks are tracked by the delegated `data-track-cta` listener in Header.
 */
export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="pb-[var(--m)] pt-section">
      <Container>
        <Grid className="gap-y-14">
          <nav aria-label="Rodapé" className="col-span-4 md:col-span-6">
            <IndexCol title="Menu">
              <div className="grid grid-cols-2 gap-x-gutter">
                <ul>
                  {NAV.map((n) => (
                    <Item key={n.href} href={n.href}>
                      {n.label}
                    </Item>
                  ))}
                </ul>
                <ul>
                  <Item href="#faq">FAQ</Item>
                  <Item href="/privacidade">Política de Privacidade</Item>
                </ul>
              </div>
            </IndexCol>
          </nav>

          <IndexCol title="Social" className="col-span-2 md:col-span-3">
            <ul>
              <li>
                <SmartLink
                  href={BRAND.instagram.digital.url}
                  className="group/s inline-flex min-h-11 flex-col justify-center py-[0.03em] pointer-fine:min-h-0"
                >
                  <span className="text-soft">Instagram</span>
                  <span className="decoration-2 underline-offset-[0.2em] group-hover/s:underline group-focus-visible/s:underline">
                    {BRAND.instagram.digital.handle}
                  </span>
                </SmartLink>
              </li>
              <li className="pt-[0.5em]">
                <SmartLink
                  href={BRAND.instagram.sports.url}
                  className="group/s inline-flex min-h-11 flex-col justify-center py-[0.03em] pointer-fine:min-h-0"
                >
                  <span className="text-soft">Instagram</span>
                  <span className="decoration-2 underline-offset-[0.2em] group-hover/s:underline group-focus-visible/s:underline">
                    {BRAND.instagram.sports.handle}
                  </span>
                </SmartLink>
              </li>
              {BRAND.email ? (
                <li className="pt-[0.5em]">
                  <TextLink
                    href={`mailto:${BRAND.email}`}
                    underline={false}
                    shuffle={false}
                    className="inline-flex min-h-11 items-center break-all py-[0.03em] pointer-fine:min-h-0"
                  >
                    {BRAND.email}
                  </TextLink>
                </li>
              ) : null}
              {BRAND.whatsapp ? <Item href={`https://wa.me/${BRAND.whatsapp}`} arrow>WhatsApp</Item> : null}
            </ul>
          </IndexCol>

          <IndexCol title="Experiência" className="col-span-2 md:col-span-3">
            <ul>
              <Item href="#signal-lab">Signal Lab</Item>
              <Item href="#echo-os">Echo OS</Item>
            </ul>
            <FxControl className="mt-[0.9em]" />
          </IndexCol>
        </Grid>

        <Grid className="gap-y-8 pt-section-half">
          <p className="voice-ui col-span-4 text-pretty md:col-span-5">{BRAND.tagline}</p>
          <div className="col-span-4 md:col-span-6 md:col-start-7">
            <Cta href="#contato" data-track-cta="footer">
              {BRAND.primaryCta}
            </Cta>
          </div>
        </Grid>

        {/* Signature: real brand strings only. Local size between `display` and `mega` so each statement holds one line on desktop. */}
        <div className="pt-section-half font-display text-[clamp(2.5rem,5.7vw,7rem)] leading-[1.04] tracking-[-0.012em]">
          <p className="text-balance lg:whitespace-nowrap">
            <Picto name="pixel-cross" className="mr-[0.12em]" />
            {BRAND.signature}
            <Picto name="arcs" sup className="ml-[0.06em]" />
          </p>
          <p lang="en" className="text-balance lg:whitespace-nowrap">
            {BRAND.closing.replace(" Make echo.", "")}{" "}
            <PictoBox cells={["ECHO", ["DIGITAL", "SPORTS"]]} className="mx-[0.06em]" /> Make echo.
          </p>
          <p className="lg:whitespace-nowrap">
            {PILLARS.map((w, i) => (
              <span key={w} className="whitespace-nowrap">
                {w}.{i < PILLARS.length - 1 ? <Picto name={PILLAR_PICTOS[i]} className="mx-[0.14em] h-[0.5em] align-[0.08em]" /> : null}
                {i < PILLARS.length - 1 ? <span className="sr-only"> </span> : null}
              </span>
            ))}
          </p>
          <p className="lg:whitespace-nowrap">
            <SmartLink href={BRAND.instagram.digital.url} className={sigLink}>
              {BRAND.instagram.digital.handle}
            </SmartLink>
            <wbr />
            <Picto name="burst" className="mx-[0.16em] h-[0.5em] align-[0.08em]" />
            <wbr />
            <SmartLink href={BRAND.instagram.sports.url} className={sigLink}>
              {BRAND.instagram.sports.handle}
            </SmartLink>
          </p>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-x-gutter gap-y-3 pt-10">
          <p className="text-small text-soft">Echo Sports é o braço esportivo do hub.</p>
          <p className="voice-ui ml-auto">©{year} Echo Digital</p>
        </div>
      </Container>
    </footer>
  );
}
