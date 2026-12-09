# Echo Digital — site institucional (v3, "editorial rail")

Website institucional, portfólio e ecossistema comercial da Echo Digital: papel, tinta, fios de 2px, serifa display enorme e grotesca grande, numa grade assimétrica de 12 colunas.

## Stack

- **Next.js 16** (App Router, Server Components por padrão), **React 19**, **TypeScript**
- **Tailwind CSS v4** — tokens e utilitários em `app/globals.css` (`@theme`); sem CSS modules
- **Radix UI** (dialog, accordion, tabs, visually-hidden) para comportamento acessível; `clsx` + `tailwind-merge` (`lib/cn.ts`), `class-variance-authority`
- **GSAP 3** (`SplitText`, `@gsap/react`) e **Lenis** para movimento e rolagem suave; as entradas usam `IntersectionObserver` (sem ScrollTrigger)
- Fontes via `next/font`: Instrument Serif, Inter Tight, Geist Mono
- Formulário de contato com **conectores** no servidor (webhook assinado, HubSpot, RD Station, Resend, Slack, Google Sheets, Notion, Airtable), ativados só por variáveis de ambiente

## Scripts

```bash
npm install
cp .env.example .env.local   # preencha apenas o que estiver confirmado
npm run dev                  # http://localhost:3000
npm run build && npm start   # produção
npm run lint                 # eslint
npx tsc --noEmit             # tipos
npm test                     # testes dos conectores e da rota /api/contact (node:test, fetch simulado)

# QA funcional (Playwright) contra o build de produção
npx next build && npx next start -p 3100
node scripts/qa-functional.cjs /tmp/qa-echo      # imprime PASS/FAIL; BASE_URL muda o alvo
```

Sem nenhum conector configurado, `/api/contact` responde 503 e o formulário mostra o briefing para envio manual — o QA espera exatamente isso. O formulário só mostra a confirmação quando a rota responde `200 { ok: true, delivered: [...] }` com pelo menos um sistema de registro.

Sem `NEXT_PUBLIC_SITE_URL`, o build de produção avisa no terminal (`[echo] NEXT_PUBLIC_SITE_URL is not set…`) e canonical, Open Graph, sitemap e robots apontam para `http://localhost:3000`.

## Onde ficam as coisas

| Caminho | O que é |
|---|---|
| `docs/DESIGN.md` | Contrato de design: gramática, tokens, regras inegociáveis, `data-testid`s |
| `docs/KIT.md` | API do kit de UI e de movimento |
| `docs/AUTOMATIONS.md` | Conectores do formulário, payload, assinatura do webhook, automações sugeridas, LGPD |
| `docs/IMPLEMENTATION.md` | Documentação de implementação, QA e pendências |
| `app/page.tsx` | Composição da home: Header, os oito capítulos, Footer |
| `app/privacidade`, `app/not-found.tsx`, `app/opengraph-image.tsx`, `app/icon.svg` | Páginas e metadados secundários |
| `app/api/contact` | Rota do formulário (+ `health`, protegida por token) |
| `components/ui` | Primitivos: grade, tipografia, pictos, links, listas, formulário, accordion, tabs |
| `components/motion` | SmoothScroll (Lenis), Reveal, Shuffle, Marquee, CursorPreview, Depixelate, hooks de efeitos |
| `components/site` | Header (+ menu), Footer, controle de efeitos visuais |
| `components/sections` | Uma seção por arquivo: Hero, Intro, Work, Services, Creator, Sports, Frequency, Lab, Contact, Faq |
| `components/engine` | Peças generativas e interativas: Resonance Engine, constelação, grafo de projetos, Echo OS, Signal Lab, formulário |
| `lib/brand.ts`, `lib/content.ts`, `lib/verticals.ts`, `lib/cases.ts`, `lib/briefing.ts` | Conteúdo oficial (pt-BR). Não inventar conteúdo fora daqui |
| `lib/connectors`, `lib/lead-meta.ts` | Camada de conectores (somente servidor) e metadados do lead |
| `automations/` | Apps Script do Google Sheets, workflow n8n, receita Make/Zapier |
| `tests/` | Testes dos conectores e da rota |
| `assets/fonts` | Fonte local usada pela imagem Open Graph |

## Efeitos e acessibilidade

`html[data-fx]` controla o movimento: `auto`/`full` (Lenis + animações), `lite` (sem Lenis nem preview de cursor), `static` (nenhuma animação). O visitante escolhe no rodapé; a escolha fica em `html[data-fx-pref]` e no `localStorage`. Com `prefers-reduced-motion`, “Automático” resolve para `static` — no carregamento e também quando é escolhido de novo. Todo o texto essencial está no HTML e é legível sem JavaScript; blocos que entram com animação ficam apenas transparentes (nunca `visibility:hidden`) até entrarem na tela.
