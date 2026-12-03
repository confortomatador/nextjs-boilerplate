/**
 * 07 Echo Signal Lab (#signal-lab) — the optional generative brand experiment.
 *
 * Server Component: caption, statement, lede and small print are server HTML; the interactive
 * engine (form, canvas stage, readout, actions) is a client leaf loaded through next/dynamic
 * (still prerendered, so the form and the readout labels are in the HTML too).
 */
import dynamic from "next/dynamic";
import { Col, Container, Display, Grid, Lede, Picto, Small } from "@/components/ui";

const SignalLab = dynamic(() => import("@/components/engine/SignalLab"));

export default function Lab() {
  return (
    <section id="signal-lab" aria-labelledby="signal-lab-titulo">
      <Container className="pt-section">
        <Grid>
          <Col as="p" span={2} start={3} md={3} mdStart={10} className="voice-ui">
            07 / 08 <span className="block whitespace-nowrap">Echo Signal Lab</span>
          </Col>
        </Grid>
        <Display as="h2" reveal id="signal-lab-titulo" className="mt-[0.9em] md:mt-[1.1em] md:max-w-[12em]">
          <Picto name="ring" /> Toda grande conexão começa com <span className="whitespace-nowrap">um sinal.</span>
          <Picto name="arcs" sup />
        </Display>

        <div className="mt-[2.6rem] md:mt-[5rem]">
          <SignalLab
            intro={
              <Lede className="max-w-[24em]">
                Qual é a frequência da sua marca? Digite um nome e gere uma composição única. Um experimento visual — opcional, rápido e só seu.
              </Lede>
            }
            privacy={<Small>Nada do que você digita é enviado ou salvo. A composição é gerada no seu navegador.</Small>}
            disclaimer={<Small>Experimento visual criativo. Não é uma avaliação de marca nem uma previsão de marketing.</Small>}
          />
        </div>
      </Container>
    </section>
  );
}
