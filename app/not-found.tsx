import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLink, Container, Display, Grid, Picto, Small } from "@/components/ui";
import { BRAND } from "@/lib/brand";

const title = "Página não encontrada";
const description = "Esta página não existe ou mudou de endereço.";

/**
 * Metadata is merged shallowly: without its own `openGraph` / `twitter` objects the 404 would inherit
 * the home's og:title, twitter:title and og:url ("/") from the root layout. No `url` and no canonical
 * here on purpose — an unmatched address has no canonical URL.
 */
export const metadata: Metadata = {
  title,
  description,
  robots: { index: false, follow: true },
  openGraph: { type: "website", locale: "pt_BR", siteName: BRAND.name, title: `${title} | ${BRAND.name}`, description },
  twitter: { card: "summary_large_image", title: `${title} | ${BRAND.name}`, description },
};

/**
 * 404 — rendered inside the root layout for any unmatched URL and for `notFound()`.
 * The home header/footer are not used here: their navigation is made of in-page anchors
 * (`#projetos`…) that only exist on "/".
 */
export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="h-header shrink-0">
        <Container className="voice-ui flex h-full items-center justify-between gap-gutter">
          <div className="flex items-center gap-[1.1em]">
            <Link href="/" className="inline-flex min-h-11 items-center whitespace-nowrap">
              <span className="sr-only">{BRAND.name} — início</span>
              <span aria-hidden="true">
                {BRAND.name}
                <span className="relative -top-[0.36em] ml-[0.05em] text-[0.62em]">®</span>
              </span>
            </Link>
            <Picto name="arcs" className="h-[0.8em]" />
          </div>
          <span className="text-soft">Erro 404</span>
        </Container>
      </header>

      <main id="conteudo" className="flex flex-1 flex-col">
        <Container className="flex flex-1 flex-col">
          <div className="border-t-2" />
          <h1 className="font-display flex-1 py-[0.06em] text-[56vw] md:text-[clamp(9rem,34vw,34rem)] leading-[0.82] tracking-[-0.03em]">
            <span className="sr-only">Erro </span>
            404
            <Picto name="burst" sup className="ml-[0.04em] h-[0.2em] align-[0.62em]" />
          </h1>

          <Grid className="gap-y-10 border-t-2 pt-[1.2rem] md:pt-[1.6rem]">
            <Display as="p" className="col-span-4 md:col-span-6">
              <Picto name="ring" className="mr-[0.14em]" />
              Este sinal não encontrou destino.
            </Display>
            <div className="col-span-4 md:col-span-6 md:col-start-7">
              <Small className="pb-[0.9em]">A página pode ter mudado de endereço ou nunca ter existido.</Small>
              <nav aria-label="Caminhos de volta">
                <ArrowLink href="/">Voltar ao início</ArrowLink>
                <ArrowLink href="/#contato" last>
                  {BRAND.primaryCta}
                </ArrowLink>
              </nav>
            </div>
          </Grid>
        </Container>
      </main>

      <footer className="shrink-0 pb-[var(--m)] pt-section-half">
        <Container className="flex flex-wrap items-end justify-between gap-x-gutter gap-y-2">
          <p className="text-small text-soft">{BRAND.signature}</p>
          <p className="voice-ui ml-auto">©{new Date().getFullYear()} Echo Digital</p>
        </Container>
      </footer>
    </div>
  );
}
