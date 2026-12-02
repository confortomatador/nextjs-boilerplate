# Echo Digital — The Resonance Experience

Website institucional, portfólio e ecossistema comercial da Echo Digital.
Next.js 16 (App Router), React 19, TypeScript, CSS puro com design tokens. Sem framework de UI e sem bibliotecas de animação — as experiências generativas são Canvas 2D / SVG próprios.

```bash
npm install
cp .env.example .env.local   # preencha o que estiver confirmado
npm run dev                  # http://localhost:3000
npm run build && npm start   # produção
```

- **Documentação completa, QA e pendências:** [`docs/IMPLEMENTATION.md`](docs/IMPLEMENTATION.md)
- **Conteúdo oficial (missão, visão, valores, contatos):** `lib/brand.ts`
- **Sete verticais:** `lib/verticals.ts`
- **Cases (banco estruturado):** `lib/cases.ts`
- **FAQ, Echo OS, Sports, medição, públicos:** `lib/content.ts`
- **QA funcional automatizado:** `node scripts/qa-functional.cjs` (com o servidor em `localhost:3100`)
