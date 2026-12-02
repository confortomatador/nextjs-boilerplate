import Link from "next/link";
import dynamic from "next/dynamic";
import { BRAND, INSTITUTIONAL, NAV, SITE_URL } from "@/lib/brand";
import { AUDIENCES, EVENTS, FAQ, SPORTS_MODALITIES, SPORTS_PHASES, TEAM, TICKER_FRONTS, TICKER_PLATFORMS } from "@/lib/content";
import { CAPABILITIES, VERTICALS } from "@/lib/verticals";
import Header from "@/components/Header";
import Cta from "@/components/Cta";
import SignalButton from "@/components/SignalButton";
import HeroStats from "@/components/HeroStats";
import Ticker from "@/components/Ticker";
import ResonanceEngine from "@/components/ResonanceEngine";
import Constellation from "@/components/Constellation";
import Portfolio from "@/components/Portfolio";
import EchoOS from "@/components/EchoOS";
import Measurement from "@/components/Measurement";
import SportsAudiences from "@/components/SportsAudiences";
import ContactForm from "@/components/ContactForm";
import { PixelCross, SegRing, Star4 } from "@/components/Glyphs";

const SignalLab = dynamic(() => import("@/components/SignalLab"));

const ld = (o: object) => ({ __html: JSON.stringify(o).replace(/</g, "\\u003c") });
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

/** The eight-chapter experience hierarchy. */
function Chapter({ n, name }: { n: string; name: string }) {
  return (
    <p className="chapter" aria-hidden="true">
      <span className="px">{n}</span>
      <span className="chapter-rule" />
      <span>{name}</span>
      <span className="chapter-of">/ 08</span>
    </p>
  );
}

/** Two signals meeting and crossing — the connection, drawn. */
function CrossingWave() {
  const lines = Array.from({ length: 7 }, (_, i) => {
    const a = 18 + i * 7;
    return `M0 ${60 - a / 2} C 160 ${60 - a * 1.4}, 300 ${60 - a / 3}, 400 60 S 640 ${60 + a * 1.2}, 800 ${60 + a / 2.4}`;
  });
  return (
    <svg className="xwave" viewBox="0 0 800 120" preserveAspectRatio="none" aria-hidden="true">
      {lines.map((d, i) => (
        <path key={i} d={d} style={{ "--i": i } as React.CSSProperties} />
      ))}
    </svg>
  );
}

export default function Home() {
  return (
    <>
      <Header />
      <main id="conteudo" tabIndex={-1}>
        {/* ============ 01 — THE SIGNAL ============ */}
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
            <HeroStats />
            <SignalButton />
          </div>
        </section>

        <div className="tickers">
          <Ticker items={TICKER_FRONTS} label="Frentes de atuação" className="tk-lime" />
          <Ticker items={TICKER_PLATFORMS} label="Plataformas" reverse className="tk-dark" />
        </div>

        <section className="manifesto sec-ivory" aria-labelledby="man-t">
          <div className="wrap">
            <Chapter n="01" name="The Signal" />
            <div className="man-grid">
              <h2 id="man-t" className="man-t" data-reveal>
                <span>Pessoas.</span>
                <span>Marcas.</span>
                <span className="man-hl">Conexões.</span>
              </h2>
              <div className="man-copy" data-reveal>
                <p className="man-kicker">
                  Mais que alcance. <strong>Relevância.</strong>
                </p>
                <p className="lede">
                  Acreditamos que influência começa com autenticidade. Que conexões reais geram oportunidades reais. E que grandes marcas não são construídas apenas pelo alcance, mas pela relevância que conquistam na vida das pessoas.
                </p>
                <p className="man-body">
                  A Echo Digital é um hub. Estratégia, creators, conteúdo, mídia, comércio e dados trabalham como um sistema só, com uma equipe responsável do começo ao fim. Onde dá para automatizar, a gente automatiza. Onde precisa de gente, tem gente.
                </p>
              </div>
            </div>
            <CrossingWave />
            <p className="man-sig">
              <span>O alcance passa.</span> <span className="hl">A relevância ecoa.</span>
            </p>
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

        {/* ============ 02 — ECHO IN ACTION ============ */}
        <section id="projetos" className="work sec-dark edge-torn" aria-labelledby="work-t">
          <div className="wrap">
            <Chapter n="02" name="Echo in Action" />
            <div className="sec-head">
              <h2 id="work-t" className="display">
                Conexões reais.
                <br />
                <em>Grandes histórias.</em>
              </h2>
              <p className="lede">Quando as pessoas certas se conectam, grandes coisas acontecem. Cada projeto começa com vozes que se encontram.</p>
            </div>
            <Portfolio />
            <div className="events" aria-labelledby="ev-t">
              <h3 id="ev-t" className="events-t">
                <span className="sticker">Onde as melhores conexões acontecem</span>
              </h3>
              <p className="fine">A Echo nos principais encontros de influência, inovação e iGaming.</p>
              <ul className="events-list" role="list">
                {EVENTS.map((e, i) => (
                  <li key={e.name} style={{ "--i": i } as React.CSSProperties}>
                    <span className="events-n">{e.name}</span>
                    <span className="events-d">{e.note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ============ 03 — THE CONSTELLATION ============ */}
        <section id="solucoes" className="eco sec-deep" aria-labelledby="eco-t">
          <div className="wrap">
            <Chapter n="03" name="The Constellation" />
            <div className="sec-head">
              <h2 id="eco-t" className="display">
                Sete verticais.
                <br />
                <em>Uma força conectada.</em>
              </h2>
              <p className="lede">Cada vertical funciona sozinha. Juntas, compartilham os mesmos dados, o mesmo time e o mesmo relatório.</p>
            </div>
            <Constellation />
          </div>
        </section>

        <section className="caps sec-lime edge-torn" aria-labelledby="caps-t">
          <div className="wrap">
            <h2 id="caps-t" className="display caps-t">
              <span>Criamos.</span> <span>Captamos.</span> <span className="caps-out">Conectamos.</span>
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
          </div>
        </section>

        {/* ============ 04 — CREATOR ECONOMY ============ */}
        <section id="creator-economy" className="creator sec-charcoal" aria-labelledby="cr-t">
          <div className="wrap">
            <Chapter n="04" name="Creator Economy" />
            <div className="creator-grid">
              <div>
                <h2 id="cr-t" className="display">
                  Influência
                  <br />
                  também é <em>negócio.</em>
                </h2>
                <p className="lede">
                  Escolhemos creators pela audiência que eles têm, e não pelo tamanho do número no perfil. E para creators e atletas que querem transformar audiência em negócio, cuidamos de posicionamento, agenda comercial, contratos e novas fontes de receita.
                </p>
                <Cta location="creator-economy" intent={{ audience: "creator" }} className="btn btn-lime">
                  Começar um projeto <span aria-hidden="true">→</span>
                </Cta>
              </div>
              <ol className="flow" role="list">
                {[
                  ["Parcerias com creators", "Marcas e vozes que fazem sentido juntas — do nano à celebridade."],
                  ["Afiliados e TikTok Shop", "Creators vendendo com link, cupom e comissão rastreados."],
                  ["Creator Ads", "O melhor conteúdo dos creators vira anúncio, veiculado pelo perfil deles."],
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

            <div className="sub" id="echo-os" aria-labelledby="os-t">
              <div className="sub-head">
                <p className="sticker sticker-dark">Echo OS · automação</p>
                <h3 id="os-t" className="sub-t">
                  A operação roda sozinha.
                  <br />
                  <em>A equipe cuida do que é criativo.</em>
                </h3>
                <p className="lede">Seis etapas de uma campanha que deixaram de depender de planilha, print de tela e cobrança por mensagem. Escolha uma etapa para ver o que acontece nela.</p>
              </div>
              <EchoOS />
            </div>

            <div className="sub sub-mx" aria-labelledby="mx-t">
              <div className="sub-head">
                <p className="sticker sticker-dark">Mensuração</p>
                <h3 id="mx-t" className="sub-t">
                  Todo relatório responde
                  <br />
                  a uma <em>pergunta de negócio.</em>
                </h3>
                <p className="lede">Antes da campanha, combinamos qual pergunta ela precisa responder. As métricas vêm dela.</p>
              </div>
              <Measurement />
            </div>
          </div>
        </section>

        {/* ============ 05 — ECHO SPORTS ============ */}
        <section id="sports" className="sports sec-dark" aria-labelledby="sp-t">
          <div className="sports-field" aria-hidden="true" />
          <div className="wrap">
            <Chapter n="05" name="Echo Sports · The Momentum" />
            <h2 id="sp-t" className="sports-t">
              <span>O jogo termina.</span>
              <span className="hl">A influência continua.</span>
            </h2>
            <div className="sports-grid">
              <p className="lede">
                O braço esportivo do hub. Atletas, clubes, ligas e marcas no mesmo time. O jogo dura noventa minutos. A conversa sobre ele dura a semana inteira.
              </p>
              <Cta location="sports" event="sports_interest" intent={{ audience: "esporte" }} className="btn btn-lime">
                Entrar em campo com a Echo <span aria-hidden="true">→</span>
              </Cta>
            </div>
          </div>
          <Ticker items={SPORTS_MODALITIES} label="Modalidades" className="tk-sport" />
          <div className="wrap">
            <h3 className="sports-sub">O calendário do jogo, coberto de ponta a ponta</h3>
            <ol className="season" aria-label="Momentos da temporada">
              {SPORTS_PHASES.map((p, i) => (
                <li key={p.name} style={{ "--i": i } as React.CSSProperties}>
                  <span className="season-n px">{p.tag}</span>
                  <span className="season-t">{p.name}</span>
                  <span className="season-d">{p.line}</span>
                </li>
              ))}
            </ol>
            <h3 className="sports-sub">Para quem a Echo Sports joga</h3>
            <SportsAudiences />
            <p className="sports-ig">
              <a className="btn btn-text" href={BRAND.instagram.sports.url} target="_blank" rel="noopener noreferrer">
                Acompanhe {BRAND.instagram.sports.handle}
                <span className="sr-only"> (Instagram, abre em nova aba)</span>
              </a>
            </p>
          </div>
        </section>

        {/* ============ 06 — OUR FREQUENCY ============ */}
        <section id="sobre" className="freq sec-lime edge-torn" aria-labelledby="fr-t">
          <div className="wrap">
            <Chapter n="06" name="Our Frequency" />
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

            <div className="people" aria-labelledby="pp-t">
              <h3 id="pp-t" className="people-t">Por trás de cada eco, existem pessoas.</h3>
              <p className="people-copy">
                Creators, artistas, atletas, marcas e o time da Echo. Nenhuma conexão acontece sozinha — e nenhuma voz é igual à outra. É por isso que cada projeto começa ouvindo.
              </p>
              <ul className="team" role="list">
                {TEAM.map((m) => (
                  <li key={m.name} className="member">
                    <span className="member-mark" aria-hidden="true">
                      {m.name
                        .split(" ")
                        .map((w) => w[0])
                        .join("")}
                    </span>
                    <span className="member-name">{m.name}</span>
                    <span className="member-role">{m.role}</span>
                  </li>
                ))}
              </ul>
              <a className="btn btn-dark" href={BRAND.instagram.digital.url} target="_blank" rel="noopener noreferrer">
                Conheça a Echo no Instagram <span className="sr-only">(abre em nova aba)</span>
              </a>
            </div>
          </div>
        </section>

        {/* ============ 07 — SIGNAL LAB ============ */}
        <section id="signal-lab" className="labsec sec-dark" aria-labelledby="lab-t">
          <div className="wrap">
            <Chapter n="07" name="Echo Signal Lab" />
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

        {/* ============ 08 — THE NEXT ECHO ============ */}
        <section id="contato" className="contact sec-deep" aria-labelledby="ct-t">
          <div className="wrap contact-grid">
            <div className="contact-head">
              <Chapter n="08" name="The Next Echo" />
              <h2 id="ct-t" className="display">
                O próximo grande eco
                <br />
                <em>começa aqui.</em>
              </h2>
              <p className="lede">Conte o que você quer construir. Diga o objetivo e a faixa de verba: voltamos com um caminho, um casting inicial e o que dá para automatizar.</p>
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

        <section id="faq" className="faq sec-ivory edge-torn" aria-labelledby="faq-t">
          <div className="wrap faq-grid">
            <div>
              <p className="eyebrow">08 · Antes de começar</p>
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
          <script type="application/ld+json" dangerouslySetInnerHTML={ld(faqLd)} />
          <script type="application/ld+json" dangerouslySetInnerHTML={ld(servicesLd)} />
        </section>
      </main>

      <footer className="ftr sec-black">
        <div className="wrap">
          <div className="ftr-top">
            <div>
              <p className="ftr-sig">{BRAND.signature}</p>
              <p className="ftr-tag">{BRAND.tagline}</p>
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
            <span aria-hidden="true" className="ftr-noise">Don&apos;t just make noise.</span>
            <span aria-hidden="true" className="ftr-echo">
              Make echo.<Star4 size={48} className="ftr-star" />
            </span>
          </p>
          <p className="ftr-pillars">
            <span className="sr-only">Influência. Conexão. Tecnologia. Impacto.</span>
            {["Influência", "Conexão", "Tecnologia", "Impacto"].map((w) => (
              <span key={w} aria-hidden="true">
                {w}.
              </span>
            ))}
          </p>
          <div className="ftr-legal">
            <p>© {new Date().getFullYear()} Echo Digital · Echo Sports é o braço esportivo do hub.</p>
            <p>O alcance passa. A relevância ecoa.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
