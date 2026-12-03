/**
 * 04 Creator Economy.
 *
 * (a) chapter caption, the statement in display serif, the paragraph + primary CTA in the right half;
 * (b) the five ways influence becomes business, as a numbered ruled index (display-serif names);
 * (c) Echo OS (#echo-os): statement, lede, the six-stage tab strip with its demo console,
 *     then "Automação para a operação da sua marca" as ruled index rows;
 * (d) Mensuração: statement, lede and the four objectives as a ruled table.
 *
 * Server Component. Client islands: the CTA (intent + tracking) and the Echo OS tabs. All text is in the HTML.
 */
import { AUTOMATIONS, ECHO_OS_STAGES } from "@/lib/content";
import { Col, Container, CountHeading, Display, Grid, Label, Lede, Picto, PictoBox } from "@/components/ui";
import { FadeUp } from "@/components/motion";
import EchoOS, { CreatorCta } from "@/components/engine/EchoOS";
import Measurement from "@/components/engine/Measurement";

/** [site] The five ways influence becomes business. */
const WAYS = [
  ["Parcerias com creators", "Marcas e vozes que fazem sentido juntas — do nano à celebridade."],
  ["Afiliados e TikTok Shop", "Creators vendendo com link, cupom e comissão rastreados."],
  ["Creator Ads", "O melhor conteúdo dos creators vira anúncio, veiculado pelo perfil deles."],
  ["Brand to Brand", "Duas marcas, um público ampliado."],
  ["Marca própria", "Da influência a um negócio do creator."],
] as const;

const two = (n: number) => String(n).padStart(2, "0");

export default function Creator() {
  return (
    <section id="creator-economy" aria-labelledby="creator-titulo">
      {/* (a) opener */}
      <Container className="pt-section">
        <Grid>
          <Col as="p" span={2} start={3} md={3} mdStart={10} className="voice-ui">
            04 / 08 <span className="block md:whitespace-nowrap">Creator Economy</span>
          </Col>
        </Grid>
        <Display as="h2" reveal id="creator-titulo" className="mt-[0.9em] md:mt-[1.1em]">
          <PictoBox cells={["04", ["Link", "Cupom"]]} /> Influência <span className="whitespace-nowrap">também é</span> negócio.
          <Picto name="star4" sup />
        </Display>
        <Grid className="mt-[2.2rem] md:mt-[3rem]">
          <Col span={4} md={6} mdStart={7}>
            <FadeUp>
              <Lede>
                Escolhemos creators pela audiência que eles têm, e não pelo tamanho do número no perfil. E para creators e atletas que querem
                transformar audiência em negócio, cuidamos de posicionamento, agenda comercial, contratos e novas fontes de receita.
              </Lede>
              <p className="mt-[2rem] md:mt-[2.6rem]">
                <CreatorCta />
              </p>
            </FadeUp>
          </Col>
        </Grid>
      </Container>

      {/* (b) five ways */}
      <Container className="pt-section-half">
        <FadeUp as="div" stagger={0.07}>
          <ol className="border-b-2">
            {WAYS.map(([name, line], i) => (
              <li key={name} className="grid-page items-baseline border-t-2 pb-[1.3rem] pt-[0.5rem] md:pb-[1.1rem] md:pt-[0.4rem]">
                <span className="voice-ui text-soft col-span-1 tabular-nums" aria-hidden="true">
                  {two(i + 1)}
                </span>
                <h3 className="voice-display col-span-3 md:col-span-6">{name}</h3>
                <p className="voice-ui col-span-3 col-start-2 mt-[0.5em] text-pretty md:col-span-5 md:col-start-8 md:mt-0">{line}</p>
              </li>
            ))}
          </ol>
        </FadeUp>
      </Container>

      {/* (c) Echo OS */}
      <div id="echo-os" role="group" aria-labelledby="echo-os-titulo">
        {/* Without JS the tabs cannot switch: show the six steps stacked. */}
        <noscript>
          <style>{`#echo-os [role="tabpanel"][data-state="inactive"]{display:block!important}`}</style>
        </noscript>
        <Container className="pt-section">
          <Label className="border-b-2 pb-[0.5em]">Echo OS · automação</Label>
          <Display as="h3" reveal id="echo-os-titulo" className="mt-[0.7em] text-balance">
            <PictoBox cells={[["Echo", "OS"], two(ECHO_OS_STAGES.length)]} /> A operação roda sozinha. A equipe cuida do que é criativo.
            <Picto name="ring" sup />
          </Display>
          <Grid className="mt-[2.2rem] md:mt-[3rem]">
            <Col span={4} md={6} mdStart={7}>
              <FadeUp>
                <Lede>
                  Seis etapas de uma campanha que deixaram de depender de planilha, print de tela e cobrança por mensagem. Escolha uma etapa para
                  ver o que acontece nela.
                </Lede>
              </FadeUp>
            </Col>
          </Grid>
          <div className="mt-[3rem] md:mt-[5rem]">
            <EchoOS />
          </div>
        </Container>

        <Container className="pt-section-half">
          <CountHeading as="h3" count={two(AUTOMATIONS.length)} countLabel={`${AUTOMATIONS.length} automações`} className="pb-[0.35em]">
            Automação para a operação da sua marca
          </CountHeading>
          <FadeUp as="div" stagger={0.06}>
            <ul className="voice-ui border-b-2">
              {AUTOMATIONS.map((a) => (
                <li key={a.name} className="grid-page border-t-2 py-[max(0.42em,10px)]">
                  <h4 className="col-span-4 md:col-span-5">{a.name}</h4>
                  <p className="text-body col-span-3 col-start-2 pb-[0.7em] pt-[0.4em] text-pretty md:voice-ui md:col-span-6 md:col-start-7 md:py-0">
                    {a.line}
                  </p>
                </li>
              ))}
            </ul>
          </FadeUp>
        </Container>
      </div>

      {/* (d) measurement */}
      <Container className="pt-section" id="mensuracao" role="group" aria-labelledby="mensuracao-titulo">
        <Label className="border-b-2 pb-[0.5em]">Mensuração</Label>
        <Display as="h3" reveal id="mensuracao-titulo" className="mt-[0.7em]">
          <Picto name="arcs" /> Todo relatório responde a uma pergunta de negócio.
          <PictoBox sup cells={[["KPI", "ROI"]]} />
        </Display>
        <Grid className="mt-[2.2rem] md:mt-[3rem]">
          <Col span={4} md={6} mdStart={7}>
            <FadeUp>
              <Lede>Antes da campanha, combinamos qual pergunta ela precisa responder. As métricas vêm dela.</Lede>
            </FadeUp>
          </Col>
        </Grid>
        <div className="mt-[3rem] md:mt-[5rem]">
          <Measurement />
        </div>
      </Container>
    </section>
  );
}
