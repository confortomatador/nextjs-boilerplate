# Echo Digital — The Resonance Experience
## Relatório de implementação

> Este documento é a entrega técnica do site: arquitetura, como manter, QA real executado, resultados medidos e o que ainda depende da Echo Digital.

---

## 1. Fontes usadas (v2)

| Fonte | Situação | Onde entrou |
|---|---|---|
| **HTML do site atual** (`Echo_Digital.html`) | Recebido na v2 | Entregas por vertical, as 6 etapas do Echo OS com o log da demonstração, automações, indicadores de mensuração, calendário D-30 → Entressafra e públicos da Echo Sports, modalidades, faixas de verba, tickers de frentes/plataformas, contadores "sinais/ecos", texto "O hub", tagline do rodapé. Marcados como `[site]` em `lib/content.ts`. |
| **Feed do Instagram @echodigital.br** (screenshots) | Recebido na v2 | Linguagem visual (lima chapado, recortes de papel rasgado, stickers inclinados, tipografia condensada em caixa-alta), logotipo minúsculo "echo / digital", eventos (SBC Summit Rio, BiS SiGMA South America, ICE Barcelona, Influent Summit 2025, São Paulo Innovation Week), Pablo Belo como CEO e fundador, contexto do Case 04. Marcados como `[ig]`. Nenhuma imagem do feed foi usada (sem direitos de uso / baixa resolução). |
| **Nova hierarquia em 8 capítulos + manifesto** (screenshots) | Recebido na v2 | Estrutura da home; "Pessoas. Marcas. Conexões." com as ondas que se cruzam; "Don't just make noise. Make echo." e "Influência. Conexão. Tecnologia. Impacto." no rodapé. |
| Benchmarking das referências externas | **Não executado** | O proxy deste ambiente bloqueia esses domínios (HTTP 403). Nenhuma afirmação se baseia em acesso a esses sites. |

### Hierarquia da experiência

| # | Capítulo | Conteúdo |
|---|---|---|
| 01 | The Signal | Hero + Resonance Engine + contadores ao vivo, tickers, manifesto "Pessoas. Marcas. Conexões.", caminhos por público |
| 02 | Echo in Action | 10 cases (editorial / constelação) + eventos |
| 03 | The Constellation | 7 verticais com entregas + "Criamos. Captamos. Conectamos." |
| 04 | Creator Economy | Influência como negócio + Echo OS (demo) + automações + mensuração |
| 05 | Echo Sports | Calendário D-30 → Entressafra, modalidades, públicos |
| 06 | Our Frequency | Missão, visão, valores (literais) + pessoas |
| 07 | Signal Lab | Experimento generativo |
| 08 | The Next Echo | Contato + FAQ + rodapé |

---

## 2. Arquitetura

```
app/
  layout.tsx            fontes (next/font), metadata, JSON-LD Organization/WebSite, script de preferência FX
  page.tsx              home — 15 capítulos, server component; JSON-LD FAQPage + Services
  globals.css           design system completo (tokens → base → componentes → seções → motion → tiers)
  privacidade/page.tsx  política de privacidade (base para revisão jurídica)
  api/contact/route.ts  endpoint de contato: validação, honeypot, rate limit, entrega por webhook
  opengraph-image.tsx   imagem social gerada (1200×630)
  sitemap.ts, robots.ts, icon.svg
components/
  ResonanceEngine.tsx   ECHO RESONANCE ENGINE (hero)
  Constellation.tsx     ECHO CONSTELLATION (7 verticais)
  Portfolio.tsx         modos Editorial / Constelação (grafo de participantes)
  CaseArt.tsx           arte generativa determinística por case (SVG, renderizada no servidor)
  SignalLab.tsx         ECHO SIGNAL LAB (lazy-loaded)
  EchoOS.tsx, Measurement.tsx, Tabs.tsx   abas acessíveis (WAI-ARIA)
  ContactForm.tsx       formulário em 3 etapas + briefing + fallback honesto
  Header.tsx            navegação, menu mobile, controle de efeitos (FX)
  Cta.tsx, SignalButton.tsx, Glyphs.tsx
lib/
  brand.ts      fonte única de conteúdo institucional (verbatim) e contatos
  verticals.ts  as sete verticais oficiais + capacidades transversais
  cases.ts      banco estruturado de cases e participantes
  content.ts    públicos, Echo OS, medição, Sports, FAQ
  briefing.ts   validação compartilhada cliente/servidor + texto do briefing
  fx.ts         tiers de renderização e preferência do visitante
  intent.ts     leva público/vertical escolhidos para o formulário
  track.ts      barramento de eventos com consentimento
  seed.ts       hash cyrb53 + PRNG mulberry32 (determinismo)
```

**Decisão de stack:** o projeto já era Next.js 16; mantive App Router com o máximo possível em Server Components (todo o texto sai no HTML estático — legível sem JavaScript, validado em teste). Removi o Tailwind do template porque o design system em CSS com tokens ficou menor e mais legível. Não adicionei GSAP, Three.js nem nenhuma dependência de runtime: dependências de produção continuam sendo apenas `next`, `react` e `react-dom`.

**Por que Canvas 2D e não WebGL/WebGPU:** com o orçamento de ≤190 nós, ≤10 ondas e ≤160 pacotes, Canvas 2D entrega a cena sem custo de inicialização de contexto GL, sem shaders para compilar e com fallback trivial. WebGL continua sendo uma evolução possível para o tier *ultra* (ver §10).

---

## 3. As três experiências generativas

### Echo Resonance Engine (`components/ResonanceEngine.tsx`)
Narrativa **voz → sinal → conexão → propagação → amplificação → relevância**:
- **Voz:** emissor (cruz de pixel + anel segmentado) ancorado à direita no desktop, embaixo no mobile.
- **Sinal:** ondas em anéis segmentados, emitidas automaticamente a cada 3–4,6 s, por clique/toque em área vazia do hero, ao passar o mouse sobre o CTA principal ou pelo botão acessível "Emitir um sinal".
- **Conexão:** nós distribuídos por *best-candidate sampling* com seed fixa (`7840`); grafo k-vizinhos (k=3).
- **Descoberta:** os nós começam **invisíveis** — a rede só aparece onde o sinal chega. Depois de descoberta, permanece visível.
- **Propagação:** pacotes viajam pelas arestas e podem seguir adiante com energia decrescente (cascata limitada).
- **Amplificação:** ondas secundárias com profundidade máxima por tier (3/2/1).
- **Equilíbrio:** a energia decai exponencialmente; tudo retorna ao repouso.
- Campo magnético sutil ao redor do ponteiro (somente mouse). Rastros de eco apenas no tier *ultra*.

### Echo Constellation (`components/Constellation.tsx`)
- Desktop (≥960 px): anel com as 7 verticais ao redor do núcleo ECHO. Ao selecionar, **o anel gira** (propriedade CSS registrada `--rot` + `cos()/sin()`) até a vertical ficar de frente para o painel; o raio selecionado ganha um pulso viajando do centro.
- Cada vertical tem um glifo com a metáfora pedida (pessoas, ramificações, ondas, convergência, ponte, emergência, feixes direcionais).
- Botões HTML reais: setas/Home/End navegam, `aria-expanded/aria-controls`, painel em HTML (nada essencial dentro do SVG).
- Mobile: vira um acordeão touch-native com glifo, nome, linha de valor e painel inline — não é o desktop encolhido.
- CTA do painel pré-seleciona a vertical no formulário de contato.
- "Projetos relacionados" só aparece quando `relatedCases` for preenchido **e** o case estiver publicado — hoje nenhuma associação case↔vertical foi confirmada, então não é exibido.

### Echo Signal Lab (`components/SignalLab.tsx`)
- Texto → hash cyrb53 → parâmetros (frequência, simetria, densidade, ritmo, espiral) → composição 1080×1080.
- Mesma seed = mesma arte (testado). "Gerar outra composição" usa variação numérica.
- Compartilhar: link `#sinal-<hash>` — **o texto digitado nunca vai para a URL**. Web Share API quando disponível, senão copia.
- Baixar PNG via `canvas.toBlob`. "Explorar minha frequência" anima (pausa sozinho fora da tela; oculto no modo estático).
- Rotulado como experimento visual, não avaliação de marca. Carregado sob demanda (`next/dynamic`).

---

## 4. Tiers de renderização adaptativa

| Tier | Quando | Orçamento |
|---|---|---|
| **ultra** | ≥8 núcleos, ≥8 GB, ponteiro fino — ou FX "Completo" | até 190 nós, 10 ondas, 160 pacotes, prof. 3, DPR ≤2, rastros |
| **balanced** | padrão | até 120 nós, 7 ondas, 90 pacotes, prof. 2, DPR ≤1,5 |
| **lite** | ≤2 núcleos/≤2 GB, Save-Data — ou FX "Leve" | até 64 nós, 4 ondas, 40 pacotes, prof. 1, DPR 1, ~30 fps |
| **static** | `prefers-reduced-motion` — ou FX "Estático" | um quadro pré-simulado; clique ainda gera um novo quadro estático |

- Monitor de frame-time: média >26 ms em 90 quadros → desce um tier automaticamente (modo Automático).
- Renderização suspensa fora da tela (IntersectionObserver) e com a aba oculta (Page Visibility).
- Rebuild em resize real (ignora oscilação da barra do navegador mobile).
- `contextlost`/`contextrestored` tratados.
- O seletor **FX** no cabeçalho (≥720 px) persiste a escolha em `localStorage`; um script de 300 bytes no `<head>` aplica a preferência antes da primeira pintura.

---

## 5. Design system

Tokens em `:root` (`app/globals.css`, seção 1): cores de marca e semânticas, escala tipográfica fluida com `clamp()`, espaçamentos, larguras, motion (`--d-fast 140ms`, `--d-base 260ms`, `--d-reveal 620ms`, `--d-cine 1100ms`, três curvas de easing).

Tipografia: **Bricolage Grotesque** (display, eixo `wdth` para a compressão editorial), **Geist** (texto/UI), **Geist Mono** (rótulos técnicos), **Pixelify Sans** (assinaturas — nunca em parágrafos, labels ou instruções). Todas OFL via Google Fonts, auto-hospedadas pelo `next/font`.

Ritmo de superfícies: preto (hero) → marfim (manifesto) → preto (cases) → carbono (constelação) → marfim (capacidades) → charcoal (creator economy) → preto (sports) → carbono (Echo OS) → marfim (impacto) → **lima** (princípios) → marfim (pessoas) → preto (Signal Lab) → carbono (contato) → marfim (FAQ) → preto absoluto (rodapé).

Motion: revelações nativas com `animation-timeline: view()` (sem JS, sem sequestro de scroll; navegadores sem suporte mostram tudo estático). A headline do hero **não é animada** (é o elemento LCP) — só os ecos tipográficos dela emergem.

---

## 6. Como manter o conteúdo

### Atualizar marca / contatos
- `lib/brand.ts` — missão, visão, valores (**manter literal**), handles, assinatura.
- Contatos verificados via variáveis de ambiente (`.env.example`). Canal vazio = canal oculto em todo o site.
- Cores oficiais: substituir os valores de `--lime`, `--carbon` etc. no topo de `app/globals.css` (e os literais `196,232,91` / `#C4E85B` em `ResonanceEngine.tsx`, `SignalLab.tsx`, `opengraph-image.tsx`, `icon.svg`).
- Logo oficial: hoje o logotipo é tipográfico (`Header.tsx` → `.logo`). Trocar por `<Image src="/logo.svg">` quando o SVG oficial existir.

### Adicionar / publicar um case (`lib/cases.ts`)
1. Os 10 cases já existem com `status: "pending-validation"` e todos os campos narrativos `null`.
2. Preencha apenas o que estiver confirmado: `title`, `context`, `echoRole`, `verifiedResults`, `deliverables`, `verticals`…
3. Fotos: coloque em `public/cases/…` e adicione em `photos` com `rightsApproved: true` — só então substituem a arte generativa.
4. Classifique participantes em `PARTICIPANTS` (`kind`, `displayName`, `profileVerified`) quando verificado.
5. Para ligar um case a uma vertical na Constelação: adicione o id em `relatedCases` da vertical **e** marque o case como `published`.

Campos `null` nunca são renderizados — não existe painel vazio nem placeholder público.

### Adicionar / editar uma vertical
`lib/verticals.ts`. `motif` escolhe o glifo (`components/Glyphs.tsx`). O número de verticais é dinâmico (o anel se redistribui).

---

## 7. Contato, privacidade e segurança

- **Fluxo:** Perfil → Objetivo (+ verticais, faixa de investimento opcional) → Contato (+ consentimento LGPD). Pré-configurado pelo público escolhido em "Por onde você quer começar?" ou pela vertical na Constelação.
- **Envio:** `POST /api/contact` valida no servidor (mesmas regras do cliente), aplica honeypot, rate limit (5 por IP a cada 10 min — em memória, por instância) e encaminha para `CONTACT_WEBHOOK_URL` com timeout de 8 s.
- **Sem webhook configurado** (estado atual): a API responde `503 not_configured` e a interface diz claramente **"Sua mensagem ainda não foi enviada"**, entregando o briefing pronto com "Copiar briefing" e "Enviar pelo Instagram Direct" (+ e-mail/WhatsApp se configurados). Nunca exibe sucesso falso.
- **Analytics:** `lib/track.ts` emite eventos (`primary_cta_click`, `contact_start`, `contact_submit_success`, `constellation_interaction`, `signal_lab_generate`…) separados em *conversion* × *exploration*. Só vão para `window.dataLayer` se `localStorage["echo-consent"] === "granted"`. **Não há banner de consentimento nem ferramenta de analytics instalada** — ver pendências. Nenhum dado de formulário entra nos eventos.
- **Headers:** `nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, HSTS (`next.config.ts`). Links externos com `rel="noopener noreferrer"`. Nenhum segredo no frontend.
- Para produção com várias instâncias, troque o rate limit em memória por um armazenamento compartilhado (ex.: Upstash/Redis) ou pelo WAF da hospedagem.

---

## 8. Deploy

Qualquer host compatível com Next.js 16 (Vercel, Netlify, Node ≥20.9).
1. Defina `NEXT_PUBLIC_SITE_URL` (canonical, sitemap, OG, JSON-LD dependem dele).
2. Defina `CONTACT_WEBHOOK_URL` (ex.: webhook de CRM, Zapier, Make, n8n) e, se confirmados, e-mail/WhatsApp públicos.
3. `npm run build && npm start`.

---

## 9. QA — o que foi realmente executado

Ambiente: build de produção (`next build` + `next start`), Chromium headless (Playwright). **Não foram testados Safari/iOS real nem Android Chrome em dispositivo real** — apenas emulação de viewport/touch no Chromium.

**Estático:** `tsc --noEmit` ✔ · `eslint` ✔ (0 erros) · `next build` ✔.

**Funcional** (`scripts/qa-functional.cjs`, 46 verificações, última execução):

| Área | Resultado |
|---|---|
| Missão, visão e 4 valores literais | ✔ |
| 20 handles exatos, 10 cases, 7 verticais, um único h1 | ✔ |
| Constelação: setas/End por teclado, CTA pré-seleciona vertical no formulário | ✔ |
| Grafo: @michael_calasans como nó compartilhado → Case 02 e 04; link volta ao editorial | ✔ |
| Echo OS: navegação por setas | ✔ |
| Signal Lab: validação de vazio, determinismo | ✔ |
| Formulário: bloqueio por etapa, foco no 1º erro, fallback honesto sem webhook, briefing com os dados | ✔ |
| API: inválido → 422, honeypot → 200 silencioso, rate limit → 429 (observado) | ✔ |
| Menu mobile: abre, foco preso, Esc fecha e devolve o foco | ✔ |
| Constelação mobile: acordeão | ✔ |
| Sem overflow horizontal (emulação mobile real) em 320/360/375/390/430/768/1024/1280/1920 | ✔ |
| `prefers-reduced-motion` → modo estático, sem erros | ✔ |
| Sem JavaScript: hero, verticais e FAQ legíveis | ✔ |
| Console sem erros | ✔ exceto o `503` esperado do contato sem webhook |

**Bugs encontrados e corrigidos durante o QA:** rede do hero quase invisível; rebuild por downgrade "esquecia" os nós descobertos; primeira onda apagada pelo ResizeObserver inicial; handles dos cases sem ponto de quebra inflando o viewport mobile para 631 px (o menu ficava inalcançável); abas do Echo OS estourando em 320 px; `aria-label` proibido em `<p>`; animação da headline atrasando o LCP; briefing perdendo linhas em branco.

**Não testado:** iOS Safari / Android reais, troca de orientação em dispositivo, recuperação de contexto gráfico perdido (código presente, não exercitado), envio real por webhook (não há endpoint), leitores de tela reais (só semântica/ARIA verificada por Lighthouse/axe).

---

## 10. Performance — resultados medidos (laboratório)

Lighthouse 12, build de produção local, Chromium headless.

| Perfil | Performance | Acessibilidade | Boas práticas | SEO | LCP | TBT | CLS | FCP |
|---|---|---|---|---|---|---|---|---|
| Desktop | **100** | **100** | **100** | **100** | 0,8 s | 0 ms | 0 | 0,5 s |
| Mobile (4G lento simulado) | **92–93** | **100** | **100** | **100** | 3,0 s | 100 ms | 0,07 | 1,7 s |

- Peso total transferido da home: ~470 KB.
- **Meta não atingida:** LCP mobile em laboratório ficou acima de 2,5 s. Causa: a headline (LCP) é repintada quando a fonte display (78 KB após remover o eixo `opsz`) chega. Próximos passos possíveis: subset da Bricolage só com os glifos usados; ou `display: "optional"` para ela (troca fidelidade tipográfica na 1ª visita por LCP).
- São números de laboratório, não Core Web Vitals de campo (p75). Medir com dados reais após o deploy.

---

## 11. [NEEDS INPUT] — pendências consolidadas

**Bloqueiam conversão**
1. **Endpoint de entrega do contato** (`CONTACT_WEBHOOK_URL`). O site anterior também não enviava mensagens; hoje o formulário gera o briefing e oferece Instagram Direct.
2. **E-mail oficial** e **WhatsApp oficial** verificados.
3. **Domínio de produção** (`NEXT_PUBLIC_SITE_URL`).

**Marca**
4. SVG oficial do logotipo "echo / digital" (hoje é uma reprodução tipográfica aproximada) e códigos de cor oficiais.
5. Ativos da Echo Sports.

**Portfólio**
6. Para cada um dos 10 cases: título, papel da Echo, entregas, resultados verificados, verticais associadas. Só o Case 04 tem contexto, e ele vem do texto do post do Instagram.
7. Fotos/vídeos com direitos de uso (as artes do feed são o material ideal, em alta resolução); nome de exibição e tipo de cada participante.
8. Confirmar o texto da lista de eventos. Ela é apresentada como **presença** da Echo, nunca como clientes. DF Bank & Flavio Augusto e Kayky Brito aparecem no feed, mas não foram citados no site: falta saber o papel da Echo.

**Institucional**
9. Confirmar **Pablo Belo — CEO e fundador**. A fonte é uma notícia da Ego Brazil republicada no perfil. Faltam retrato com direito de uso, biografia e os demais integrantes do time.
10. Endereço — "Av. Paulista, 1636" segue **não publicado** até confirmação.
11. Razão social, CNPJ e DPO para a Política de Privacidade; revisão jurídica.

**Produto / serviços**
12. Echo OS e automações (agentes de atendimento, CRM, social listening, painéis, operação de afiliados, presença em IA) foram preservados do site anterior. Confirmar que continuam sendo ofertas ativas. A demo segue rotulada "Demonstração · dados de exemplo".
13. Analytics desejado + banner de consentimento.

### Próxima ação de maior impacto
**Configurar `CONTACT_WEBHOOK_URL` e publicar e-mail/WhatsApp oficiais.** Em seguida, enviar as artes e os vídeos originais dos cases em destaque (01, 02, 03, 08) com autorização de uso, para substituir as composições generativas por prova real.
