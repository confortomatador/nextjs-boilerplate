import Link from "next/link";
import dynamic from "next/dynamic";
import { BRAND, INSTITUTIONAL, NAV, SITE_URL } from "@/lib/brand";
import { AUDIENCES, FAQ, SPORTS_AUDIENCES, SPORTS_PHASES } from "@/lib/content";
import { CAPABILITIES, VERTICALS } from "@/lib/verticals";
import Header from "@/components/Header";
import Cta from "@/components/Cta";
import SignalButton from "@/components/SignalButton";
import ResonanceEngine from "@/components/ResonanceEngine";
import Constellation from "@/components/Constellation";
import Portfolio from "@/components/Portfolio";
import EchoOS from "@/components/EchoOS";
import Measurement from "@/components/Measurement";
import ContactForm from "@/components/ContactForm";
import { PixelCross, SegRing, Star4 } from "@/components/Glyphs";

const SignalLab = dynamic(() => import("@/components/SignalLab"));

const faqLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};
const servicesLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Verticais estratégicas da Echo Digital",
  itemListElement: VERTICALS.map((v, i) => ({
    "@type": "ListItem",
    position: i + 1,
    item: { "@type": "Service", name: v.name, description: v.line, provider: { "@id": `${SITE_URL}/#org` }, areaServed: "BR" },
  })),
};

function Chapter({ n, name }: { n: string; name: string }) {
  return (
    <p className="chapter" aria-hidden="true">
      <span className="px">{n}</span>
      <span className="chapter-rule" />
      <span>{name}</span>
    </p>
  );
}

export default function Home() {
  return (
    <>
      <Header />
      <main id="conteudo" tabIndex={-1}>
        {/* 01 — THE SIGNAL */}
        <section id="inicio" className="hero sec-dark" aria-labelledby="hero-t">
          <ResonanceEngine className="hero-canvas" />
          <div className="hero-scrim" aria-hidden="true" />
          <div className="wrap hero-in">
            <p className="eyebrow hero-eyebrow">
              <PixelCross size={12} /> Ecossistema de influência, criatividade e negócios
            </p>
            <h1 id="hero-t" className="hero-t">
              <span className="echo-line" data-text="Sua marca fala.">Sua marca fala.</span>
              <span className="echo-line echo-line--lime" data-text="O mundo ecoa.">O mundo ecoa.</span>
            </h1>
            <p className="hero-lede">
              Conectamos talentos, marcas e oportunidades para transformar influência em relevância, experiências e negócios.
            </p>
            <div className="hero-ctas">
              <Cta location="hero" className="btn btn-primary btn-lg" resonate>
                Começar um projeto <span aria-hidden="true">→</span>
              </Cta>
              <a href="#solucoes" className="btn btn-text">Explorar o ecossistema</a>
            </div>
          </div>
          <div className="wrap hero-foot">
            <p className="hero-sig px">{BRAND.signature}</p>
            <SignalButton />
          </div>
        </section>

        {/* 02 — THE CONNECTION / MANIFESTO */}
        <section id="sobre" className="manifesto sec-ivory" aria-labelledby="man-t">
          <div className="wrap">
            <Chapter n="02" name="The Connection" />
            <div className="man-grid">
              <h2 id="man-t" className="display man-t" data-reveal>
                Mais que alcance.
                <br />
                <em>Relevância.</em>
              </h2>
              <div className="man-copy" data-reveal>
                <p className="lede">
                  Acreditamos que influência começa com autenticidade. Que conexões reais geram oportunidades reais. E que grandes marcas não são construídas apenas pelo alcance, mas pela relevância que conquistam na vida das pessoas.
                </p>
                <ol className="chain" aria-label="Como um sinal se torna relevância">
                  {["Voz", "Sinal", "Conexão", "Propagação", "Amplificação", "Relevância"].map((w, i) => (
                    <li key={w} style={{ "--i": i } as React.CSSProperties}>
                      <span className="px">0{i + 1}</span> {w}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
            <div className="paths" aria-labelledby="paths-t">
              <h3 id="paths-t" className="paths-t">Por onde você quer começar?</h3>
              <ul className="paths-list" role="list">
                {AUDIENCES.map((a) => (
                  <li key={a.id}>
                    <Cta
                      className="path"
                      location="audience-path"
                      event="audience_path_selected"
                      intent={{ audience: a.id }}
                      href={a.id === "esporte" ? "#sports" : "#contato"}
                    >
                      <span className="path-t">{a.label}</span>
                      <span className="path-d">{a.line}</span>
                      <span className="path-h">{a.hint}</span>
                      <span className="path-arrow" aria-hidden="true">→</span>
                    </Cta>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 03 — ECHO IN ACTION */}
        <section id="projetos" className="work sec-dark" aria-labelledby="work-t">
          <div className="wrap">
            <Chapter n="03" name="Echo in Action" />
            <div className="sec-head">
              <h2 id="work-t" className="display">
                Conexões reais.
                <br />
                Grandes histórias.
              </h2>
              <p className="lede">Quando as pessoas certas se conectam, grandes coisas acontecem. Cada projeto começa com vozes que se encontram.</p>
            </div>
            <Portfolio />
          </div>
        </section>

        {/* 04 — THE CONSTELLATION */}
        <section id="solucoes" className="eco sec-deep" aria-labelledby="eco-t">
          <div className="wrap">
            <Chapter n="04" name="The Constellation" />
            <div className="sec-head">
              <h2 id="eco-t" className="display">
                Sete verticais.
                <br />
                <em>Uma força conectada.</em>
              </h2>
              <p className="lede">Cada vertical é um caminho diferente para a mesma ideia: conectar uma voz autêntica às pessoas e oportunidades certas.</p>
            </div>
            <Constellation />
          </div>
        </section>

        {/* 05 — CREATIVE CAPABILITIES */}
        <section className="caps sec-ivory" aria-labelledby="caps-t">
          <div className="wrap">
            <Chapter n="05" name="Creative Capabilities" />
            <h2 id="caps-t" className="display caps-t">
              <span>Criamos.</span> <span>Captamos.</span> <span className="hl">Conectamos.</span>
            </h2>
            <ul className="caps-list" role="list">
              {CAPABILITIES.map((c, i) => (
                <li key={c.title} className="cap" data-reveal>
                  <span className="cap-n px">0{i + 1}</span>
                  <h3 className="cap-t">{c.title}</h3>
                  <p>{c.line}</p>
                  <SegRing size={88} segments={12 + i * 6} className="cap-ring" />
                </li>
              ))}
            </ul>
            <p className="caps-foot">Estratégia e execução no mesmo fluxo: a ideia nasce conectada a quem vai dizê-la e a quem precisa ouvi-la.</p>
          </div>
        </section>

        {/* 06 — CREATOR ECONOMY */}
        <section className="creator sec-charcoal" aria-labelledby="cr-t">
          <div className="wrap creator-grid">
            <div>
              <Chapter n="06" name="Creator Economy" />
              <h2 id="cr-t" className="display">
                Influência
                <br />
                também é <em>negócio.</em>
              </h2>
              <p className="lede">
                Uma voz com credibilidade pode abrir muito mais do que uma campanha. No ecossistema Echo, a influência se conecta a parcerias, vendas, novas marcas e novos negócios.
              </p>
              <Cta location="creator-economy" intent={{ audience: "creator" }} className="btn btn-lime">
                Começar um projeto <span aria-hidden="true">→</span>
              </Cta>
            </div>
            <ol className="flow" role="list">
              {[
                ["Parcerias com creators", "Marcas e vozes que fazem sentido juntas."],
                ["Afiliados e TikTok Shop", "Conteúdo que leva à descoberta e à compra."],
                ["Brand to Brand", "Duas marcas, um público ampliado."],
                ["Marca própria", "Da influência a um negócio do creator."],
              ].map(([t, d], i) => (
                <li key={t} data-reveal style={{ "--i": i } as React.CSSProperties}>
                  <span className="flow-n px">0{i + 1}</span>
                  <span className="flow-t">{t}</span>
                  <span className="flow-d">{d}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 07 — ECHO SPORTS */}
        <section id="sports" className="sports sec-dark" aria-labelledby="sp-t">
          <div className="sports-field" aria-hidden="true" />
          <div className="wrap">
            <Chapter n="07" name="Echo Sports · The Momentum" />
            <h2 id="sp-t" className="sports-t">
              <span>O jogo termina.</span>
              <span className="hl">A influência continua.</span>
            </h2>
            <div className="sports-grid">
              <p className="lede">Conectamos o universo esportivo a novas possibilidades de comunicação, relevância e negócios.</p>
              <ul className="sports-aud" role="list" aria-label="Para quem">
                {SPORTS_AUDIENCES.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
            <ol className="season" aria-label="Momentos da temporada">
              {SPORTS_PHASES.map((p, i) => (
                <li key={p.name} style={{ "--i": i } as React.CSSProperties}>
                  <span className="season-n px">0{i + 1}</span>
                  <span className="season-t">{p.name}</span>
                  <span className="season-d">{p.line}</span>
                </li>
              ))}
            </ol>
            <div className="sports-ctas">
              <Cta location="sports" event="sports_interest" intent={{ audience: "esporte" }} className="btn btn-lime">
                Começar um projeto <span aria-hidden="true">→</span>
              </Cta>
              <a className="btn btn-text" href={BRAND.instagram.sports.url} target="_blank" rel="noopener noreferrer">
                Explorar Echo Sports {BRAND.instagram.sports.handle}
                <span className="sr-only"> (Instagram, abre em nova aba)</span>
              </a>
            </div>
          </div>
        </section>

        {/* 08 — ECHO OS */}
        <section id="echo-os" className="intel sec-deep" aria-labelledby="os-t">
          <div className="wrap">
            <Chapter n="08" name="Echo OS · The Intelligence Layer" />
            <div className="sec-head">
              <h2 id="os-t" className="display">
                A inteligência
                <br />
                por trás da influência.
              </h2>
              <p className="lede">Um fluxo de trabalho em seis etapas, do primeiro briefing ao fechamento. Navegue pelas etapas no seu ritmo.</p>
            </div>
            <EchoOS />
          </div>
        </section>

        {/* 09 — IMPACT */}
        <section className="impact sec-ivory" aria-labelledby="im-t">
          <div className="wrap impact-grid">
            <div>
              <Chapter n="09" name="The Impact" />
              <h2 id="im-t" className="display">
                Influência que pode ser compreendida.
                <br />
                <em>Estratégia que pode ser medida.</em>
              </h2>
              <p className="lede">Cada objetivo pede uma leitura diferente. Definimos os indicadores junto com a marca, antes da campanha ir ao ar.</p>
            </div>
            <Measurement />
          </div>
        </section>

        {/* 10 — OUR FREQUENCY */}
        <section className="freq sec-lime" aria-labelledby="fr-t">
          <div className="wrap">
            <Chapter n="10" name="Our Frequency" />
            <h2 id="fr-t" className="display freq-t">Nossa frequência é humana.</h2>
            <div className="freq-grid">
              <article className="freq-card freq-mission">
                <h3 className="eyebrow">Missão · o sinal central</h3>
                <p>{INSTITUTIONAL.mission}</p>
              </article>
              <article className="freq-card freq-vision">
                <h3 className="eyebrow">Visão · o horizonte</h3>
                <p>{INSTITUTIONAL.vision}</p>
              </article>
              <section className="freq-values" aria-labelledby="val-t">
                <h3 id="val-t" className="eyebrow">Valores · o que sustenta a rede</h3>
                <ul role="list">
                  {INSTITUTIONAL.values.map((v, i) => (
                    <li key={v.name}>
                      <span className="px">0{i + 1}</span>
                      <strong>{v.name}</strong>
                      <span>{v.metaphor}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        </section>

        {/* 11 — PEOPLE */}
        <section className="people sec-ivory" aria-labelledby="pp-t">
          <div className="wrap people-grid">
            <Chapter n="11" name="The People" />
            <h2 id="pp-t" className="display">Por trás de cada eco, existem pessoas.</h2>
            <p className="lede">
              Creators, artistas, atletas, marcas e o time da Echo. Nenhuma conexão acontece sozinha — e nenhuma voz é igual à outra. É por isso que cada projeto começa ouvindo.
            </p>
            <a className="btn btn-dark" href={BRAND.instagram.digital.url} target="_blank" rel="noopener noreferrer">
              Conheça a Echo no Instagram <span className="sr-only">(abre em nova aba)</span>
            </a>
          </div>
        </section>

        {/* 12 — SIGNAL LAB */}
        <section id="signal-lab" className="labsec sec-dark" aria-labelledby="lab-t">
          <div className="wrap">
            <Chapter n="12" name="Echo Signal Lab" />
            <div className="sec-head">
              <h2 id="lab-t" className="display">
                Toda grande conexão
                <br />
                começa com um <em>sinal.</em>
              </h2>
              <p className="lede">Qual é a frequência da sua marca? Digite um nome e gere uma composição única. Um experimento visual — opcional, rápido e só seu.</p>
            </div>
            <SignalLab />
          </div>
        </section>

        {/* 13 — THE NEXT ECHO */}
        <section id="contato" className="contact sec-deep" aria-labelledby="ct-t">
          <div className="wrap contact-grid">
            <div className="contact-head">
              <Chapter n="13" name="The Next Echo" />
              <h2 id="ct-t" className="display">
                O próximo grande eco
                <br />
                <em>começa aqui.</em>
              </h2>
              <p className="lede">Conte o que você quer construir. Vamos descobrir como conectar sua marca às pessoas certas.</p>
              <ul className="contact-alt" role="list">
                <li>
                  <a href={BRAND.instagram.digital.url} target="_blank" rel="noopener noreferrer">
                    {BRAND.instagram.digital.handle} <span className="sr-only">(Instagram, abre em nova aba)</span>
                  </a>
                </li>
                <li>
                  <a href={BRAND.instagram.sports.url} target="_blank" rel="noopener noreferrer">
                    {BRAND.instagram.sports.handle} <span className="sr-only">(Instagram, abre em nova aba)</span>
                  </a>
                </li>
                {BRAND.email && (
                  <li>
                    <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
                  </li>
                )}
              </ul>
            </div>
            <ContactForm />
          </div>
        </section>

        {/* 14 — FAQ */}
        <section id="faq" className="faq sec-ivory" aria-labelledby="faq-t">
          <div className="wrap faq-grid">
            <div>
              <Chapter n="14" name="FAQ" />
              <h2 id="faq-t" className="display">Perguntas frequentes</h2>
            </div>
            <div className="faq-list">
              {FAQ.map((f) => (
                <details key={f.q} className="qa">
                  <summary>
                    <span>{f.q}</span>
                    <span className="qa-i" aria-hidden="true" />
                  </summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, "\\u003c") }} />
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(servicesLd).replace(/</g, "\\u003c") }} />
        </section>
      </main>

      {/* 15 — FINAL RESONANCE */}
      <footer className="ftr sec-black">
        <div className="wrap">
          <div className="ftr-top">
            <div>
              <p className="ftr-sig">{BRAND.signature}</p>
              <Cta location="footer" className="btn btn-lime btn-lg">
                Começar um projeto <span aria-hidden="true">→</span>
              </Cta>
            </div>
            <nav aria-label="Rodapé" className="ftr-nav">
              <ul role="list">
                {NAV.map((n) => (
                  <li key={n.href}>
                    <a href={n.href}>{n.label}</a>
                  </li>
                ))}
                <li>
                  <a href="#faq">FAQ</a>
                </li>
                <li>
                  <Link href="/privacidade">Política de Privacidade</Link>
                </li>
              </ul>
              <ul role="list">
                <li>
                  <a href={BRAND.instagram.digital.url} target="_blank" rel="noopener noreferrer">
                    Instagram {BRAND.instagram.digital.handle}
                  </a>
                </li>
                <li>
                  <a href={BRAND.instagram.sports.url} target="_blank" rel="noopener noreferrer">
                    Instagram {BRAND.instagram.sports.handle}
                  </a>
                </li>
              </ul>
            </nav>
          </div>
          <p className="ftr-mega">
            <span className="sr-only">{BRAND.closing}</span>
            <span aria-hidden="true">MAKE IT</span>
            <span aria-hidden="true" className="ftr-echo">
              ECHO<Star4 size={48} className="ftr-star" />
            </span>
          </p>
          <div className="ftr-legal">
            <p>© {new Date().getFullYear()} Echo Digital. Todos os direitos reservados.</p>
            <p>O alcance passa. A relevância ecoa.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
