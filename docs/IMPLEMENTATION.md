# Echo Digital — relatório de implementação (v3, "editorial rail")

> Entrega técnica do site na versão 3: o que existe, como manter, o que foi testado (com os números
> reais da última execução), o que **não** foi testado e o que ainda depende da Echo Digital.
> Este documento substitui o relatório da v2. Nenhum número da v2 (Lighthouse, QA) foi trazido para cá.

Última verificação: 2026-12-03, build de produção `next build` servido em `http://localhost:3100`.

---

## 1. Stack

| Camada | O que é usado |
|---|---|
| Framework | Next.js 16 (App Router, Server Components por padrão), React 19, TypeScript |
| Estilo | Tailwind CSS v4 (`@import "tailwindcss"` + `@theme` em `app/globals.css`); sem CSS modules |
| Comportamento | Radix UI: dialog (menu), accordion (verticais, FAQ), tabs (Echo OS), visually-hidden; `clsx` + `tailwind-merge` (`lib/cn.ts`), `class-variance-authority` |
| Movimento | GSAP 3 (`gsap`, `SplitText`, `@gsap/react`) e Lenis. **Sem ScrollTrigger**: as entradas usam `IntersectionObserver` (`components/motion/useEnter.ts`) |
| Fontes | `next/font`: Instrument Serif (display), Inter Tight (texto/UI), Geist Mono (console e rótulos técnicos) |
| Formulário | `POST /api/contact` + 9 conectores no servidor (`lib/connectors`), ligados só por variáveis de ambiente |
| Testes | `node:test` (conectores e rota, `fetch` simulado) e Playwright/Chromium (`scripts/qa-functional.cjs`) |

Rotas geradas pelo build: `/`, `/privacidade`, `/_not-found`, `/api/contact`, `/api/contact/health`,
`/opengraph-image`, `/icon.svg`, `/robots.txt`, `/sitemap.xml`.

## 2. Contrato de design

O contrato é **`docs/DESIGN.md`** (gramática, tokens, regras inegociáveis, `data-testid`s) e a API do kit
está em **`docs/KIT.md`**. Em resumo: papel `#F5F5EA`, tinta `#0A0A0A`, fios de 2px, serifa display
enorme + grotesca grande, grade assimétrica de 12 colunas (4 no celular), lima `#C4E85B` como único
acento (painel do menu, seleção, marcas de ativo/hover, foco sobre tinta, tipo do hero sobre mídia —
**nunca** como texto sobre papel). Superfícies escuras são mídia (hero, console do Echo OS, palco do
Signal Lab, abertura de Sports); todo o resto é papel.

Decisões desta rodada que tocam o contrato:

- O bloco "Pessoas" de *Our Frequency* era uma faixa lima de ponta a ponta. Isso não está entre os
  usos de lima do contrato e fazia o cabeçalho (com `mix-blend-mode: difference`) aparecer em índigo.
  Agora é um bloco de papel aberto por um fio de 2px. Se a faixa lima for desejada, o caminho é
  alterar `docs/DESIGN.md` §2 e `docs/KIT.md`, não remendar o cabeçalho.
- As legendas de capítulo seguem os oito nomes do contrato: 05 é "Echo Sports" e 07 é "Signal Lab".
- ScrollTrigger saiu do contrato (`DESIGN.md` §3, `KIT.md`): estava registrado sem nenhum gatilho.

## 3. Estrutura: capítulos e seções

`app/page.tsx` compõe `Header`, os oito capítulos dentro de `<main id="conteudo">` e `Footer`.

| # | Capítulo | Seção (`components/sections`) | Âncoras | Conteúdo |
|---|---|---|---|---|
| 01 | The Signal | `Hero`, `Intro` | `#inicio`, `#sinal` | Hero 100svh com o Resonance Engine, H1 (LCP, nunca animado), contadores, "Emitir um sinal"; manifesto e caminhos por público |
| 02 | Echo in Action | `Work` | `#projetos` | 10 cases como linhas editoriais ⇄ grafo "Constelação"; lista de eventos (presença, não clientes) |
| 03 | The Constellation | `Services` | `#solucoes` | 7 verticais (diagrama + accordion) e "Criamos. Captamos. Conectamos." |
| 04 | Creator Economy | `Creator` | `#creator-economy`, `#echo-os`, `#mensuracao` | Echo OS (6 etapas, demonstração rotulada), automações, mensuração |
| 05 | Echo Sports | `Sports` | `#sports` | Calendário D-30 → entressafra, modalidades, públicos |
| 06 | Our Frequency | `Frequency` | `#sobre` | Missão, visão e valores (literais de `lib/brand.ts`), pessoas, time |
| 07 | Signal Lab | `Lab` | `#signal-lab` | Composição generativa a partir de um nome |
| 08 | The Next Echo | `Contact`, `Faq` | `#contato`, `#faq` | Briefing em 3 passos, canais, 9 perguntas frequentes (+ JSON-LD) |

Outras páginas: `/privacidade` (texto-base LGPD, `[NEEDS INPUT]`), 404 (`app/not-found.tsx`, `noindex`,
sem canonical, com `og:title` / `twitter:title` / descrição próprios e sem `og:url`), imagem Open Graph (`app/opengraph-image.tsx`).

Pastas: `components/ui` (primitivos), `components/motion` (SmoothScroll, Reveal, FadeUp, RuleDraw,
Shuffle, Marquee, CursorPreview, Depixelate, hooks), `components/site` (Header + menu, Footer,
FxControl), `components/sections`, `components/engine` (peças generativas e interativas),
`lib/*` (conteúdo oficial e utilitários), `lib/connectors` (somente servidor).

Todo o texto vem de `lib/brand.ts`, `lib/content.ts`, `lib/verticals.ts`, `lib/cases.ts` e
`lib/briefing.ts`. Campos `null` de um case nunca são renderizados.

## 4. Experiências de assinatura

| Experiência | Arquivo | Notas |
|---|---|---|
| **Echo Resonance Engine** (hero) | `components/engine/ResonanceEngine.tsx`, `HeroStats.tsx`, `SignalButton.tsx` | Canvas 2D. A mira da voz (cruz, anel segmentado, eixo) é reduzida conforme o espaço livre entre os textos e não é desenhada quando sobram menos de ~22 px para cada lado; os anéis de sinal ficam mais fracos quanto mais estreita a faixa livre. Níveis `ultra / balanced / lite / static` escolhidos por capacidade do aparelho e tempo de quadro; em `static` desenha um quadro só. O canvas e os contadores são decorativos para leitores de tela; o botão "Emitir um sinal" confirma cada toque numa região `role="status"` ("Sinal emitido."). |
| **Grafo de projetos** | `components/engine/WorkGraph.tsx` | Participantes num anel, cases como caixas numeradas no anel interno. As caixas são distribuídas por ângulo com afastamento mínimo (0,34 rad), então os dez números ficam sempre legíveis. O SVG é decorativo; a lista de participantes e a saída ao vivo carregam a mesma informação. |
| **Echo Constellation** | `components/engine/Constellation.tsx` | Diagrama + accordion Radix de 7 verticais. No celular, ao abrir uma linha a de cima fecha; a linha escolhida é trazida de volta para baixo do cabeçalho se sair da tela (conferido de novo ao fim da animação). Sem JS os 7 painéis ficam abertos. O HTML do servidor é sempre o do desktop (primeira linha aberta); abaixo de 1024 px uma linha só **aparece** aberta depois que o visitante a escolhe (`data-chosen` na raiz + variantes `vt-open` / `vt-shut` em `globals.css`), então a altura do servidor e a do cliente são iguais em qualquer largura. A animação de abertura só vale para linhas escolhidas. |
| **Echo OS** | `components/engine/EchoOS.tsx` | Tabs Radix sobre um console (mídia escura), rotulado "Demonstração · dados de exemplo". Sem JS as seis etapas aparecem empilhadas (`<noscript>` em `Creator.tsx`). |
| **Echo Signal Lab** | `components/engine/SignalLab.tsx` | Tudo no navegador; o texto digitado não é enviado. Determinístico (mesmo nome → mesmo sinal). Cada geração é anunciada na região `aria-live` ("Sinal #… gerado. Frequência…"). |
| **Placas dos cases** | `components/engine/CaseArt.tsx`, `CaseArtClient.tsx` | SVG generativo determinístico; o reticulado é **um** `<path>`. As placas (preview do cursor e miniaturas) são desenhadas só no cliente, onde aparecem, e não entram no HTML do servidor. |
| **Movimento** | `components/motion/*` | Lenis só com ponteiro fino e `data-fx` auto/full. Estados ocultos são aplicados por JS, apenas abaixo da dobra, e só com `opacity` (nunca `visibility:hidden`): o texto continua na árvore de acessibilidade, alcançável por Tab e pela busca da página. O bloco aparece ao receber foco e tudo é restaurado em `beforeprint`. |

**Preferência de efeitos.** `html[data-fx]` é o modo **resolvido** que todos os componentes leem;
`html[data-fx-pref]` é o que a pessoa escolheu no rodapé (guardado em `localStorage["echo-fx"]`).
"Automático" com `prefers-reduced-motion` resolve para `static` — no script de boot (`app/layout.tsx`)
e em `setFx` (`lib/fx.ts`), de forma idêntica.

**Links com hash no carregamento** (`/#contato`). `SmoothScroll` recoloca o alvo sob o cabeçalho
enquanto a página assenta (fontes, hidratação), por até 2,5 s após o `load`, e desiste no primeiro
gesto do visitante (o script de boot marca `data-touched` já antes da hidratação). Vale nos dois
caminhos: com Lenis (pelo próprio Lenis) e com rolagem nativa — toque, `lite`, `static` — por um
`window.scrollTo` instantâneo, que também interrompe a rolagem suave do navegador.

## 5. Formulário, conectores e automações

Guia completo: **`docs/AUTOMATIONS.md`**. Arquivos prontos em `automations/` (Apps Script do Google
Sheets, workflow n8n, receita Make/Zapier).

**Fluxo.** Perfil → Objetivo (+ verticais e verba, opcionais) → Contato (+ consentimento). Enter em
um campo avança o passo. `POST /api/contact` valida no servidor com as mesmas regras do cliente
(`lib/briefing.ts`), enriquece (fila, tier, UTM) e entrega aos conectores configurados.

**Regra de honestidade.** O formulário só mostra "Sinal recebido" quando a rota responde
`200 { ok: true, delivered: [...] }` com pelo menos um sistema de registro. Qualquer outro resultado —
incluindo o `200 { ok: true }` silencioso do campo-armadilha — mostra a alternativa honesta: o
briefing pronto para copiar e os canais oficiais.

| Resposta | Quando |
|---|---|
| `200 { ok, delivered }` | ao menos um sistema de registro aceitou |
| `200 { ok }` | campo-armadilha preenchido; nada é entregue |
| `400 bad_request` | corpo inválido, maior que 32 KB (contado em bytes, sem carregar tudo), `content-type` diferente de `application/json`, ou `sec-fetch-site: cross-site` |
| `422 invalid` | campos inválidos (inclui e-mail em forma de lista e objetivo/verba fora das listas) |
| `429 rate_limited` | mais de 5 envios em 10 min do mesmo endereço (melhor esforço, por instância) |
| `502 delivery_failed` | todos os sistemas de registro configurados falharam |
| `503 not_configured` | nenhum sistema de registro configurado (estado atual) |

**Conectores e variáveis** (todas somente servidor; lista completa e comentários em `.env.example`):

| Conector | Tipo | Variáveis |
|---|---|---|
| `webhook` | registro | `CONTACT_WEBHOOK_URL`, `CONTACT_WEBHOOK_SECRET` (assinatura HMAC, opcional) |
| `hubspot` | registro | `HUBSPOT_PORTAL_ID`, `HUBSPOT_FORM_GUID`; opcionais `HUBSPOT_FIELD_PREFIX`, `HUBSPOT_SUBSCRIPTION_TYPE_ID`, `HUBSPOT_SKIP_CONSENT` |
| `rdstation` | registro | `RDSTATION_API_KEY`; opcionais `RDSTATION_CONVERSION_ID`, `RDSTATION_SKIP_CUSTOM_FIELDS` |
| `resend-notify` | registro | `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, `CONTACT_NOTIFY_EMAIL` |
| `sheets` | registro | `GOOGLE_SHEETS_WEBAPP_URL`, `GOOGLE_SHEETS_SECRET` |
| `notion` | registro | `NOTION_TOKEN`, `NOTION_DATABASE_ID`; opcionais `NOTION_VERSION`, `NOTION_PROPERTIES` |
| `airtable` | registro | `AIRTABLE_TOKEN`, `AIRTABLE_BASE_ID`, `AIRTABLE_TABLE`; opcional `AIRTABLE_FIELDS` |
| `slack` | melhor esforço | `SLACK_WEBHOOK_URL`; opcional `SLACK_INCLUDE_CONTACT` |
| `resend-autoreply` | melhor esforço | `CONTACT_AUTOREPLY=true` (+ as do Resend); opcionais `CONTACT_AUTOREPLY_REPLY_TO`, `CONTACT_REPLY_SLA` |

Operação: `CONTACT_HEALTH_TOKEN` (≥16 caracteres) habilita `GET /api/contact/health`, que lista só os
ids dos conectores configurados. Públicas: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_CONTACT_EMAIL`,
`NEXT_PUBLIC_CONTACT_WHATSAPP`. Sem `NEXT_PUBLIC_SITE_URL`, o build de produção avisa no terminal e
canonical, Open Graph, sitemap e robots apontam para `http://localhost:3000`.

Comportamentos que importam para quem opera:

- **Redirecionamento é falha.** Os conectores não seguem 301/302/303 (o POST viraria um GET sem
  corpo e o 200 final contaria como entrega). Só o Sheets segue, porque o Apps Script responde por
  redirecionamento e o corpo `{"ok":true}` é conferido.
- **Um 2xx do webhook só diz que a plataforma aceitou o evento.** A receita n8n responde 200 logo
  após conferir a assinatura; falhas posteriores são invisíveis para o site. Combine o webhook com
  um registro direto (Sheets ou e-mail interno) e ligue os alertas de erro da plataforma.
- **Resposta automática com texto fixo.** Não repete nome, empresa nem mensagem: o endereço é
  informado pelo visitante e não é verificado.
- **Prova de consentimento.** A frase exata vai para o HubSpot, o payload do webhook, o e-mail
  interno e o corpo da página do Notion. O RD Station recebe a base legal sem a frase; Sheets e
  Airtable recebem a coluna "Consentimento".
- **Airtable recebe o texto como digitado**; a proteção contra fórmulas (apóstrofo inicial) fica só
  no Sheets.
- **Limite de envios não é proteção contra abuso.** Vive na memória de cada instância e usa o
  endereço informado pela plataforma (`x-vercel-forwarded-for` / `x-real-ip`, ou o último salto de
  `x-forwarded-for`). Sem endereço conhecido, o limite não é aplicado.

**Medição.** `lib/track.ts` emite eventos DOM e só os envia a `window.dataLayer` se
`localStorage["echo-consent"] === "granted"`. Nada no site grava esse valor e nenhuma ferramenta de
analytics é carregada. Conteúdo de formulário nunca entra nos eventos.

## 6. O que foi testado, e como

Tudo abaixo foi executado em 2026-12-03 contra o código atual. Navegador: Chromium (Playwright),
no ambiente de desenvolvimento.

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | sem erros (exit 0) |
| `npx eslint .` | sem erros nem avisos (exit 0) |
| `npm test` | **68 testes, 68 passaram, 0 falharam** (13 suítes) |
| `npx next build` | compilou; 10 páginas estáticas geradas; aviso esperado de `NEXT_PUBLIC_SITE_URL` não definido |
| `node scripts/qa-functional.cjs <dir>` | **91 verificações, 91 passaram, 0 falharam** |

`npm test` cobre: regras de tier e fila; a requisição de cada um dos 9 conectores; assinatura HMAC;
política de sucesso; 4xx/5xx/rede/tempo esgotado sem exceção; 301 como falha (e `redirect: follow`
só no Sheets); resposta automática sem texto do visitante; prova de consentimento no e-mail interno
e no Notion; cortes que não quebram emoji; Airtable sem apóstrofo; e a rota (200, 422, 429 pelo salto
mais próximo, 400 por bytes / `content-length` / `content-type` / cross-site, honeypot, 502, 503) e
`/health` (token errado do mesmo tamanho, esquema sem diferenciar maiúsculas).

`scripts/qa-functional.cjs` cobre, no build de produção: hero e CTA, âncoras do cabeçalho e do
rodapé, Lenis por modo, verticais por teclado, grafo de projetos, Echo OS, Signal Lab, os três
passos do formulário (validação, foco, passo 3 abrindo limpo, alternativa honesta sem conector),
FAQ, API (422, honeypot, 429, health), menu no celular, ausência de rolagem horizontal em 320, 360,
375, 390, 430, 768, 1024, 1280, 1920 e 2560 px, modo estático (`prefers-reduced-motion`) e leitura
sem JavaScript. Duas verificações foram alteradas nesta rodada, ambas para ficar mais exigentes:
o controle de efeitos agora deve mostrar "Automático" (a preferência) com `data-fx=static` e
continuar estático ao escolher "Automático" de novo; e o passo 3 deve abrir sem erros, sem
`aria-invalid` e com foco no título.

Verificação dirigida das correções (script fora do repositório, 88 verificações, 88 passaram;
reexecutado no build final desta rodada com o mesmo resultado), com os números medidos. As linhas
sobre links com hash, altura servidor × cliente, hero, mira, Signal Lab, LCP / CLS, espaçamento de
texto em 320–390 px e 404 vêm de scripts próprios da última rodada:

| Área | Medido |
|---|---|
| Documento da home | **478.897 bytes** (73.773 com o gzip do servidor) no build final; antes das correções de peso: 1.826.480 / 259.248 |
| Elementos no DOM após carregar | 2.712 (390 px, toque) · 2.849 (1440 px) · 2.838 (1024 px, toque, com as 10 miniaturas) |
| `requestAnimationFrame` em 2 s parado no fim da página | 0 em modo estático (desktop e celular); 120 em auto no desktop (o ticker que move o Lenis) |
| Links com hash | contextos novos, alvo medido 3,5 s após o `load`, 8 âncoras em rodízio (`sports`, `signal-lab`, `contato`, `faq`, `echo-os`, `solucoes`, `projetos`, `sobre`). **Toque 390×844, CPU 4–8×: 40 de 40 a 80 px exatos. Desktop 1440×900 com Lenis: 20 de 20 a 80 px.** `prefers-reduced-motion` no toque: 5 de 5. Antes: 8 de 47 cargas no toque terminavam 637 px fora e as demais a 122 px |
| Altura servidor × cliente | altura de cada seção amostrada a cada quadro desde o primeiro layout: nenhuma muda depois de o HTML estar completo, em 390×844 (antes: `#solucoes` 2945 → 2228, −717 px após a hidratação) e em 1440×900 (antes: `#solucoes` 2143 → 2575, +432 px, o painel aberto ficava com altura 0 até a hidratação) |
| Cancelamento da correção de hash (toque) | com a ancoragem de rolagem desligada e um espaçador de 600 px inserido acima do alvo: sem gesto, o alvo volta a 80 px (4 de 4); depois de um toque, a página fica onde está (4 de 4) |
| Hero em telas baixas | altura do hero = altura da tela, H1 e os dois CTAs dentro da primeira tela em 320×568, 360×640, 390×640, 344×700, 667×375, 844×390, **1024×560, 1024×600, 1280×600, 1366×650, 1920×600**, e também 390×844, 768×1024, 1024×768, 1280×720, 1366×768, 1440×700, 1440×900, 1920×1080. Antes: 1024×560/600 (608 px), 1280×600 (648), 1366×650 (662) e 1920×600 (698) passavam da tela |
| Mira do Resonance Engine | capturas em 320×568 e 667×375, paradas e com um sinal a 0,45 s do disparo: a mira cabe na faixa livre (reduzida em 320×568) e não encosta na linha "Emitir um sinal" nem no H1; o anel do sinal cruza o texto bem mais fraco. Conferido a olho, não por medição de pixels |
| Campo do Signal Lab | texto de exemplo medido contra a largura útil do campo: cabe em 320, 360, 390, 399 ("Marca, palavra ou ideia", 192 px), 400, 430 e 1440 px (texto completo) |
| LCP / CLS (local) | Playwright + `PerformanceObserver`, build de produção em `localhost`, **rede sem limitação**, 7 cargas por cenário. Nesta rodada: desktop 1440×900 LCP mediana **116 ms** (84–136); celular 390×844 com CPU 4× LCP mediana **212 ms** (184–232); CLS **0** em todas. Medição anterior no mesmo ambiente: 108 ms e 172 ms, CLS 0. O elemento LCP é o H1 no desktop e o parágrafo de abertura do hero no celular; os dois têm `opacity: 1`, sem `transform`, `clip-path` ou animação já no primeiro quadro. **Não são números de Lighthouse nem de campo** |
| Grafo | dez caixas 01–10, nenhuma interseção, em 1280, 1440 e 2560 px |
| "Criamos. / Captamos. Conectamos." | quebra forçada após a primeira palavra em 768, 1024, 1280, 1440, 1920 e 2560 px; quebra livre em 390 px |
| Blocos com entrada animada | 0 títulos e 0 links com `visibility:hidden`; mesma quantidade de paradas de Tab no `<main>` em modo padrão e estático (73 em 1440 px, 68 em 390 px); nada transparente após `beforeprint` |
| Accordion de verticais | linha aberta permanece visível e com foco em 390×844 (animado, estático e por toque), 640×450 e 1440×900 |
| Menu no celular | "Fechar" continua na tela com o painel rolado até o fim (320×568, 390×844, 844×390); depois de um link, o foco vai para a seção e o próximo Tab fica dentro dela; Escape devolve o foco a "Menu" |
| Espaçamento de texto (WCAG 1.4.12) | sem rolagem horizontal e CTA do cabeçalho dentro da tela em 390, 1024, 1280 e 1440 px; layout padrão do rodapé e da navegação inalterado em 1024, 1440, 1920 e 2560 px. **320, 344, 360, 375 e 390 px**: `scrollWidth` amostrado a cada quadro durante a rolagem da página inteira, com o estilo aplicado antes e depois do carregamento — nunca passa da largura da tela (antes: 367 px em 320, 344 e 360). Havia três causas: "Representatividade" (título de valor em `#sobre`), "começa aqui." (`nowrap` em `#contato`) e "Conectamos." (`nowrap` em `#solucoes`). No layout padrão nenhuma palavra de título é partida (333 palavras conferidas em 320, 344, 360, 390, 768, 1024 e 1440 px) |
| Sem JavaScript | as 6 etapas do Echo OS visíveis; com JS, exatamente 1 |
| Formulário | caminho do campo-armadilha preenchido no navegador: resposta `200 {ok:true}` e a interface mostra a alternativa, nunca "Sinal recebido" |
| Metadados | `/privacidade` com `og:url`, `og:title` e canonical próprios; 404 (status 404) com título, descrição, `og:title` e `twitter:title` "Página não encontrada \| Echo Digital", `noindex, follow`, sem `og:url` e sem canonical; a home mantém os seus |

As áreas alteradas foram recapturadas e conferidas a olho (hero em telas baixas, título de
capacidades, grafo, bloco "Pessoas", rodapé, menu, formulário, miniaturas em tablet). Na última
rodada: hero em 320×568, 667×375, 1024×560, 1280×600, 1920×600, 1440×900 e 390×844; título de
capacidades em 320 px com e sem o espaçamento forçado; campo do Signal Lab em 320 px. Os scripts
dessas medições ficam fora do repositório; só `scripts/qa-functional.cjs` é versionado.

## 7. O que NÃO foi testado

- **Nenhum conector contra o serviço real.** Não há credenciais nem acesso de rede a esses
  fornecedores neste ambiente; os testes usam `fetch` simulado. A reação do Notion/Airtable/HubSpot a
  cada payload só se confirma com um envio ao vivo (lista em `docs/AUTOMATIONS.md` §9).
- **Lighthouse neste build.** Não foi executado. Os únicos números de desempenho são os de LCP e
  CLS da tabela acima: Playwright no build de produção local, rede sem limitação, CPU 4× só no
  cenário de celular. Não há pontuação, TBT, INP nem medição com rede 4G simulada, e nenhum dado de
  campo.
- **Rolagem por toque real durante o carregamento.** O cancelamento da correção de hash foi
  verificado com um toque sintético e um deslocamento forçado de layout, não com um dedo
  arrastando a página num aparelho.
- **Leitores de tela reais** (NVDA, JAWS, VoiceOver, TalkBack). As regiões ao vivo, o foco e a árvore
  de acessibilidade foram conferidos pelo DOM, não por voz.
- **Auditoria automática de acessibilidade (axe) e de contraste** não foram reexecutadas nesta rodada.
- **Safari, Firefox e aparelhos físicos.** Só Chromium, com emulação de toque e de viewport.
- **Zoom de 200–400 %** além do que os testes de largura e de espaçamento de texto cobrem.
- **Impressão**: só se conferiu que nada fica transparente após `beforeprint`; o layout impresso não
  foi revisado.
- **Carga e abuso** do endpoint de contato.
- **Deploy em hospedagem real** (cabeçalhos da plataforma, limite de envios entre instâncias).

## 8. Limitações conhecidas

0. **Troca de fonte em rede lenta.** Com rede limitada (150 ms de latência, 1,6 Mbps) o documento
   encolhe quando as webfonts substituem as fontes de reserva, cerca de 1,2 s após a navegação:
   −514 px a 390×844 e −144 px a 1440×900. CLS medido nesses casos: 0 no celular, 0,002 a 1440×900 e
   0,016–0,033 em cargas com âncora a 1280×720 (dentro da meta de 0,1). As âncoras continuam
   terminando no alvo (25/25). Sem limitação de rede não há mudança de altura. Ajustar as métricas
   das fontes de reserva resolveria e não foi feito. A página 404 também sai com a tag `robots`
   duplicada (as duas com `noindex`).
1. **Limite de envios por instância.** Para proteção real: desafio anti-robô (Turnstile/hCaptcha) ou
   contador compartilhado (Upstash/Redis). Nenhum está implementado.
2. **Campo-armadilha chama-se `website`.** Um preenchimento automático pode ativá-lo; nesse caso o
   lead não é entregue e a pessoa vê a alternativa honesta (copiar o briefing), não uma confirmação.
   Renomear o campo reduziria esses casos e não foi feito nesta rodada.
3. **Documento de 479 KB** (73 KB gzip). O que resta é texto, SVGs inline dos pictos e o payload de
   hidratação; o motor do Signal Lab continua pré-renderizado de propósito.
4. **Miniaturas dos cases dependem de JS.** São decorativas (`aria-hidden`); sem JS a linha do case
   fica igual, só sem a miniatura.
5. **Constellation antes da hidratação, abaixo de 1024 px.** As alturas já coincidem, mas o
   diagrama vem do servidor com a primeira vertical destacada em lima e perde o destaque quando o
   React assume (é só cor, fica abaixo da dobra). O `aria-expanded` da primeira linha também é
   `true` no HTML do servidor e passa a `false` na hidratação.
6. **Com espaçamento de texto forçado**, a navegação do cabeçalho quebra em duas linhas e passa da
   faixa de 64 px; e palavras de título maiores que a linha são partidas no meio, sem hífen
   ("Conectamo / s.", "Representatividade", "começa aqu / i."; em 320 px também "Automação",
   "calendário", "estratégicas", "influenciadores", "frequentes"). Nada é cortado nem sai da tela.
7. **Texto de exemplo do Signal Lab.** Abaixo de 400 px vira "Marca, palavra ou ideia"; a troca
   acontece na hidratação (o HTML do servidor traz o texto longo), sem mudar o layout.
8. **Hero em telas muito baixas.** Verificado até 1024×560 no desktop e 667×375 / 320×568 no
   celular. Abaixo disso (por exemplo 1920×480) entra o modo `squat`, que esconde os contadores;
   não foi revisado em larguras de desktop.
9. **Enter sobre um `<select>`** abre a lista (comportamento do navegador) em vez de avançar o passo.
10. **Sem `NEXT_PUBLIC_SITE_URL`**, URLs absolutas apontam para `localhost:3000` (há aviso no build).
11. **Página de privacidade** é um texto-base: não traz controlador, CNPJ, endereço nem encarregado.
12. **Sem banner de consentimento nem analytics.** `lib/track.ts` está pronto, mas nada concede o
    consentimento, então nenhum evento sai do navegador.

## 9. Como manter o conteúdo

- **Marca e contatos:** `lib/brand.ts`. Missão, visão e valores são literais — não parafrasear.
  E-mail e WhatsApp vêm de variáveis de ambiente; canal vazio fica oculto em todo o site.
- **Cases:** `lib/cases.ts`. Preencha só o que estiver confirmado; `status: "published"` apenas com
  fatos e direitos aprovados. Fotos em `public/cases/…` com `rightsApproved: true` substituem a arte
  generativa. Os handles são exatos.
- **Verticais e capacidades:** `lib/verticals.ts` (o anel e o accordion se redistribuem).
- **Eventos, time, Echo OS, automações, mensuração, Sports, FAQ:** `lib/content.ts`.
- **Objetivos e faixas de verba do formulário:** `lib/briefing.ts` (`GOALS`, `BUDGETS`). O servidor
  recusa valores fora dessas listas.
- **Operadores na página de privacidade:** `PROCESSORS` em `app/privacidade/page.tsx` — manter igual
  aos conectores realmente ligados.

## 10. Deploy

Qualquer hospedagem compatível com Next.js 16 (Node ≥ 20.9; os conectores usam `String.toWellFormed`,
disponível a partir do Node 20).

1. Defina `NEXT_PUBLIC_SITE_URL`.
2. Ligue pelo menos dois sistemas de registro (ex.: CRM + planilha ou e-mail interno) e, se
   confirmados, e-mail e WhatsApp públicos.
3. `npm run build && npm start`.
4. Faça o teste ao vivo de cada conector (`docs/AUTOMATIONS.md` §9) antes de divulgar.

## 11. [NEEDS INPUT] — pendências consolidadas

**Bloqueiam conversão**

1. **Destino do formulário.** Nenhum conector está configurado: hoje todo envio termina na
   alternativa "copie seu briefing". Definir quais sistemas de registro ligar e fornecer as credenciais.
2. **E-mail e WhatsApp oficiais** verificados (`NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_CONTACT_WHATSAPP`).
3. **Domínio de produção** (`NEXT_PUBLIC_SITE_URL`).

**Privacidade e jurídico**

4. Razão social do controlador, CNPJ, endereço e contato do encarregado (DPO) para `/privacidade`;
   revisão jurídica do texto; prazo de retenção e responsável por pedidos de titulares.
5. Lista dos operadores realmente ativos (depende do item 1).
6. Decisão sobre analytics e banner de consentimento.

**Marca**

7. SVG oficial do logotipo e códigos de cor oficiais (o wordmark hoje é tipográfico).
8. Ativos da Echo Sports.
9. Manter ou não a faixa lima no bloco "Pessoas" (hoje papel, conforme o contrato).

**Portfólio**

10. Para cada um dos 10 cases: título, papel da Echo, entregas, resultados verificados e verticais
    associadas. Só o Case 04 tem contexto, vindo do texto do post no Instagram; o papel da Echo nele
    segue pendente.
11. Fotos e vídeos com direito de uso; nome de exibição e tipo de cada participante.
12. Confirmar a lista de eventos (apresentada como presença, nunca como clientes) e as datas, se
    devem voltar a aparecer — a de "BiS SiGMA South America" foi retirada por estar sem ano.

**Institucional**

13. Confirmar "Pablo Belo — CEO e fundador" (fonte: notícia republicada no perfil); retrato com
    direito de uso, biografia e demais integrantes do time.
14. Endereço: segue **não publicado** até confirmação.

**Produto**

15. Confirmar que Echo OS e as automações listadas continuam sendo ofertas ativas. A demonstração
    segue rotulada "Demonstração · dados de exemplo".
16. Prazo de resposta que a equipe cumpre (`CONTACT_REPLY_SLA`); sem ele, nenhum prazo é prometido.

### Próxima ação de maior impacto

Ligar dois sistemas de registro do formulário e fazer o teste ao vivo. Em seguida, publicar os
canais oficiais e completar a página de privacidade.
