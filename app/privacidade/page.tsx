import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLink, Container, Display, Grid, Lede, Picto, PictoBox, Small, TextLink } from "@/components/ui";
import { FadeUp } from "@/components/motion";
import { BRAND } from "@/lib/brand";

const description = "Como a Echo Digital trata os dados enviados pelo site.";

export const metadata: Metadata = {
  title: "Política de Privacidade",
  description,
  alternates: { canonical: "/privacidade" },
  // openGraph is replaced as a whole (not deep-merged with the layout's), so the shared fields are repeated.
  openGraph: { type: "website", locale: "pt_BR", siteName: BRAND.name, url: "/privacidade", title: "Política de Privacidade | Echo Digital", description },
  twitter: { card: "summary_large_image", title: "Política de Privacidade | Echo Digital", description },
};

/**
 * Operators that may receive form data, depending on which connectors are configured
 * (see lib/connectors and app/api/contact). Keep in sync with the connectors actually enabled.
 */
const PROCESSORS = [
  { name: "Plataforma de automação via webhook", role: "Encaminhamento do contato" },
  { name: "CRM, como HubSpot ou RD Station", role: "Gestão do atendimento" },
  { name: "Resend", role: "Entrega de e-mails" },
  { name: "Slack", role: "Aviso interno à equipe" },
  { name: "Google Sheets", role: "Registro dos contatos" },
  { name: "Notion", role: "Registro dos contatos" },
  { name: "Airtable", role: "Registro dos contatos" },
] as const;

/** One ruled index row: number + heading in the left half, text in the right half (cols 7–12). */
function Row({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  const id = `secao-${n}`;
  return (
    <FadeUp as="section" aria-labelledby={id} className="grid-page gap-y-[0.9em] border-t-2 pb-[2.6em] pt-[max(0.34em,9px)] voice-ui md:pb-[3.2em]">
      <h2 id={id} className="col-span-4 flex items-baseline gap-gutter md:col-span-5">
        <span aria-hidden="true" className="text-soft w-[2ch] shrink-0 tabular-nums">
          {String(n).padStart(2, "0")}
        </span>
        <span className="sr-only">{n}. </span>
        <span className="text-pretty">{title}</span>
      </h2>
      <div className="col-span-4 max-w-[34em] space-y-[0.8em] text-pretty md:col-span-6 md:col-start-7">{children}</div>
    </FadeUp>
  );
}

/**
 * [NEEDS INPUT] Base text prepared for LGPD review. Must be validated by the
 * agency's legal counsel and completed with the controller's legal name,
 * CNPJ, address and DPO contact before publication.
 *
 * The home header/footer are not used here: their navigation is made of in-page anchors
 * (`#projetos`…) that only exist on "/". This page carries its own wordmark line and closing links.
 */
export default function Privacidade() {
  return (
    <>
      <header className="h-header">
        <Container className="voice-ui flex h-full items-center justify-between gap-gutter">
          <div className="flex items-center gap-[1.1em]">
            <Link href="/" className="inline-flex min-h-11 items-center whitespace-nowrap">
              <span className="sr-only">{BRAND.name} — voltar ao início</span>
              <span aria-hidden="true">
                {BRAND.name}
                <span className="relative -top-[0.36em] ml-[0.05em] text-[0.62em]">®</span>
              </span>
            </Link>
            <Picto name="arcs" className="h-[0.8em]" />
          </div>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-[0.4em] whitespace-nowrap decoration-2 underline-offset-[0.2em] hover:underline focus-visible:underline"
          >
            <Picto name="arrow-left" className="h-[0.62em]" />
            Início
          </Link>
        </Container>
      </header>

      <main id="conteudo">
        <Container>
          <div className="border-t-2" />
          <Display as="h1" size="mega" className="pb-[0.5em] pt-[0.12em]">
            Política de Privacidade
            <PictoBox sup cells={["LGPD"]} className="ml-[0.08em]" />
          </Display>

          <Grid className="gap-y-6 pb-section-half">
            <Small className="col-span-4 md:col-span-3 md:col-start-3">Dados enviados por este site</Small>
            <Lede className="col-span-4 text-pretty md:col-span-6 md:col-start-7">
              Transparência sobre os dados que você compartilha com a Echo Digital por meio deste site.
            </Lede>
          </Grid>

          <div className="border-b-2">
            <Row n={1} title="Quais dados coletamos">
              <p>
                Pelo formulário “Começar um projeto”: nome, empresa ou perfil, e-mail, WhatsApp (opcional), objetivo, verticais de
                interesse, faixa de investimento (opcional) e a mensagem que você escrever. Não coletamos dados sensíveis.
              </p>
              <p>
                Junto com o envio registramos dados técnicos: parâmetros de campanha (UTM) presentes no endereço, o site de
                origem, a página do envio, data e hora. O endereço IP é usado apenas de forma transitória para evitar abuso.
              </p>
            </Row>

            <Row n={2} title="Para que usamos">
              <p>
                Exclusivamente para responder ao seu contato e conversar sobre o projeto proposto. A base legal é o seu
                consentimento, registrado no envio do formulário.
              </p>
            </Row>

            <Row n={3} title="Experiências interativas">
              <p>
                O Echo Signal Lab gera a composição inteiramente no seu navegador. O texto digitado não é enviado nem armazenado.
                Links compartilhados contêm apenas um código numérico do sinal.
              </p>
            </Row>

            <Row n={4} title="Preferências e medição">
              <p>
                O site guarda localmente, no seu navegador, a preferência de efeitos visuais e, apenas durante a sessão, o
                perfil e a vertical que você escolher. Este site não carrega ferramentas de analytics de terceiros, e o
                conteúdo de formulários nunca é enviado a ferramentas de medição.
              </p>
            </Row>

            <Row n={5} title="Compartilhamento">
              <p>
                Os dados do formulário são encaminhados apenas ao sistema de atendimento da Echo Digital. Não vendemos dados
                pessoais.
              </p>
            </Row>

            <Row n={6} title="Operadores e integrações">
              <p>
                O sistema de atendimento pode usar serviços de terceiros que tratam os dados do formulário em nome da Echo
                Digital. Cada um deles só recebe dados quando configurado; os que não estiverem em uso não recebem nada.
              </p>
              <ul className="border-b-2">
                {PROCESSORS.map((p) => (
                  <li key={p.name} className="flex flex-wrap items-baseline justify-between gap-x-gutter border-t-2 py-[max(0.34em,9px)]">
                    <span>{p.name}</span>
                    <span className="text-small text-soft">{p.role}</span>
                  </li>
                ))}
              </ul>
              <p>
                Esses serviços atuam como operadores, apenas para as finalidades descritas nesta política, e alguns podem
                processar dados fora do Brasil. Você pode pedir a lista dos operadores ativos pelos canais indicados em “Seus
                direitos”.
              </p>
            </Row>

            <Row n={7} title="Seus direitos">
              <p>
                Você pode solicitar acesso, correção, portabilidade ou exclusão dos seus dados, e revogar o consentimento a
                qualquer momento, pelos canais oficiais da Echo Digital
                {BRAND.email ? (
                  <>
                    {" "}
                    ou pelo e-mail <TextLink href={`mailto:${BRAND.email}`} shuffle={false}>{BRAND.email}</TextLink>
                  </>
                ) : (
                  <>
                    , como o Instagram{" "}
                    <TextLink href={BRAND.instagram.digital.url}>{BRAND.instagram.digital.handle}</TextLink>
                  </>
                )}
                .
              </p>
            </Row>

            <Row n={8} title="Retenção">
              <p>Mantemos os dados apenas pelo tempo necessário para tratar a sua solicitação e cumprir obrigações legais.</p>
            </Row>
          </div>

          <Grid className="pt-section">
            <nav aria-label="Continuar" className="col-span-4 md:col-span-6 md:col-start-7">
              <ArrowLink href="/">Voltar ao início</ArrowLink>
              <ArrowLink href="/#contato" last>
                {BRAND.primaryCta}
              </ArrowLink>
            </nav>
          </Grid>
        </Container>
      </main>

      <footer className="pb-[var(--m)] pt-section">
        <Container>
          <p className="font-display text-display leading-[1.04] text-balance">
            <Picto name="pixel-cross" className="mr-[0.12em]" />
            {BRAND.signature}
            <Picto name="arcs" sup className="ml-[0.06em]" />
          </p>
          <div className="flex flex-wrap items-end justify-between gap-x-gutter gap-y-3 pt-10">
            <p className="voice-ui flex flex-wrap gap-x-[1em]">
              <TextLink href={BRAND.instagram.digital.url} underline={false} block arrow="arrow-up-right">
                {BRAND.instagram.digital.handle}
              </TextLink>
              <TextLink href={BRAND.instagram.sports.url} underline={false} block arrow="arrow-up-right">
                {BRAND.instagram.sports.handle}
              </TextLink>
            </p>
            <p className="voice-ui ml-auto">©{new Date().getFullYear()} Echo Digital</p>
          </div>
        </Container>
      </footer>
    </>
  );
}
