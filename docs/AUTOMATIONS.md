# Conectores do formulário e automações

Guia para a equipe da Echo Digital. Explica para onde o formulário "Começar um projeto" pode enviar
cada briefing, como ligar cada destino e quais automações valem a pena.

**O que foi testado.** Tudo aqui foi testado com `fetch` simulado (`npm test`, 58 testes): montagem
de URL, cabeçalhos, corpo, assinatura, política de sucesso e falhas. **Nenhum conector foi chamado
contra o serviço real** — o ambiente de desenvolvimento não tem acesso a esses fornecedores e não há
credenciais. Antes de divulgar o site, faça o teste ao vivo de cada conector ligado (seção 8).

## 1. Como funciona

```
formulário → POST /api/contact → validação, honeypot, limite por IP (melhor esforço)
           → enriquecimento (fila, tier, UTM) → conectores configurados, em paralelo
```

- Cada conector liga sozinho quando as variáveis de ambiente dele estão preenchidas
  (`.env.example`). Não há painel: é configuração do servidor (Vercel › Settings › Environment Variables).
- **Sistemas de registro** (decidem o sucesso): `webhook`, `hubspot`, `rdstation`, `resend-notify`,
  `sheets`, `notion`, `airtable`.
- **Melhor esforço** (nunca decidem o sucesso, só rodam depois de um registro dar certo): `slack`,
  `resend-autoreply`. Assim ninguém recebe "recebemos seu briefing" se ele não foi guardado.

| Situação | Resposta | O que a pessoa vê |
|---|---|---|
| Pelo menos um sistema de registro aceitou | `200 {ok:true, delivered:[ids]}` | Confirmação |
| Nenhum sistema de registro configurado | `503 not_configured` | "Copie seu briefing" + canais |
| Todos os configurados falharam | `502 delivery_failed` | Mesma alternativa honesta |
| Dados inválidos | `422 invalid` + erros por campo | Erros no formulário |
| Mais de 5 envios em 10 min do mesmo IP (melhor esforço, por instância) | `429 rate_limited` | Aviso para tentar depois |
| Corpo que não é JSON, maior que 32 KB, ou pedido vindo de outro site | `400 bad_request` | Alternativa honesta |
| Campo-armadilha preenchido (robô) | `200 {ok:true}` sem `delivered` | Alternativa honesta — o formulário só confirma quando `delivered` vem preenchido |

**O limite por IP não é proteção contra abuso.** Ele vive na memória de cada instância do servidor
(em serverless, cada instância conta sozinha) e usa o endereço informado pela plataforma
(`x-vercel-forwarded-for` / `x-real-ip`, ou o último salto de `x-forwarded-for`). Contra spam de
verdade é preciso um desafio anti-robô (ex.: Turnstile/hCaptcha) ou um contador compartilhado
(ex.: Upstash/Redis) — nenhum dos dois está implementado.

Os logs do servidor mostram apenas ids e estados, por exemplo
`[contact] ok hubspot=ok sheets=http_500 slack=ok`. Nunca nome, e-mail ou mensagem.

Código: `lib/connectors/` (um arquivo por conector), `app/api/contact/route.ts`.
Checagem opcional: `GET /api/contact/health` com `Authorization: Bearer $CONTACT_HEALTH_TOKEN`
lista só os ids configurados (não chama nenhum fornecedor).

### Fila e tier (ajuda de roteamento, não julgamento)

| Perfil escolhido | `queue` | | Verba mensal declarada | `tier` |
|---|---|---|---|---|
| Sou marca | `marcas` | | Acima de R$ 250 mil | `A` |
| Sou creator | `creators` | | R$ 80 mil a R$ 250 mil | `A` |
| Atleta ou clube | `sports` | | R$ 20 mil a R$ 80 mil | `B` |
| Parceiro de negócios | `negocios` | | Até R$ 20 mil | `C` |
| | | | Ainda não sei / em branco | `unknown` |

O tier vem **somente** da faixa que a pessoa declarou. Serve para ordenar a fila de atendimento;
não mede a qualidade do contato. Creators e atletas quase sempre ficam `unknown`: roteie pela fila.
A regra está em `lib/connectors/enrich.ts` — mudar ali muda em todos os destinos.

## 2. Qual conector escolher

**Pilha recomendada para começar (agência brasileira de influência):**

1. **RD Station Marketing** como CRM de marketing, se a agência já usa RD (é o padrão do mercado
   brasileiro, com base legal LGPD nativa). Quem já vive no HubSpot usa **HubSpot** no lugar. Um dos dois, não ambos.
2. **Resend — aviso interno** para o e-mail comercial, com reply-to do lead: a equipe responde direto da caixa de entrada.
3. **Google Sheets** como cópia de segurança independente do CRM.
4. **Slack** para o alerta imediato.
5. **Resposta automática** (Resend) depois que o domínio de envio estiver verificado.

Com essa pilha, se o CRM cair, o e-mail e a planilha ainda guardam o briefing e o formulário continua respondendo com sucesso.

| Conector | Para quê | Esforço | Custo do serviço* |
|---|---|---|---|
| `webhook` | Zapier, Make, n8n, Pipedream ou sistema próprio. Máxima flexibilidade. | 15 min + montar o fluxo (1–2 h) | Plano da plataforma |
| `hubspot` | CRM com funil, tarefas e responsável | 30–45 min (formulário + propriedades) | CRM gratuito atende |
| `rdstation` | Automação de marketing e lead scoring no padrão BR | 30 min (chave + campos `cf_`) | Plano RD Station Marketing |
| `resend-notify` | Briefing na caixa de entrada da equipe | 20 min (verificar domínio: SPF/DKIM) | Faixa gratuita costuma bastar |
| `resend-autoreply` | Confirmação por e-mail para quem enviou | +5 min | Mesmo plano |
| `slack` | Alerta em canal | 5 min | Incluído no Slack |
| `sheets` | Registro simples e backup | 15 min (colar o script) | Gratuito |
| `notion` | Pipeline visual leve, bom para candidaturas de creators | 30 min (banco + propriedades) | Plano atual do Notion |
| `airtable` | Base com visões e automações próprias | 30 min (tabela + token) | Plano atual do Airtable |

\* Planos e limites mudam: confirme no site de cada fornecedor.

**Dois caminhos, escolha um por destino.** Ou o site fala direto com o CRM/Slack/planilha
(conectores diretos — menos peças, recomendado), ou o site envia para um `webhook` e o n8n/Make/Zapier
faz tudo. Ligar o HubSpot direto **e** um fluxo que também cria o contato gera duplicidade.

## 3. Configuração por conector

Todas as variáveis são **somente servidor**. Depois de alterar, faça um novo deploy.

### 3.1 Webhook genérico
1. Crie o gatilho na plataforma (Zapier *Catch Raw Hook*, Make *Custom webhook*, n8n *Webhook*).
2. `CONTACT_WEBHOOK_URL` = URL https do gatilho.
3. `CONTACT_WEBHOOK_SECRET` = `openssl rand -hex 32` (recomendado). O mesmo valor fica na plataforma para conferir a assinatura (seção 5).
4. O destino precisa responder 2xx em até 8 s; qualquer outra resposta conta como falha.

**Redirecionamento conta como falha.** O site não segue 301/302/303 (um redirecionamento transformaria o
POST em um GET sem corpo e o `200` final seria contado como entrega). Configure sempre a URL final do
webhook — sem barra a mais ou a menos, sem domínio antigo. A única exceção é o Google Sheets (Apps Script
responde por redirecionamento, e o corpo `{"ok":true}` é conferido).

**Um `2xx` do webhook só diz que a plataforma aceitou o evento.** Zapier, Make e n8n respondem antes de
gravar no CRM/planilha (a receita `automations/n8n-lead-intake.workflow.json` responde 200 logo após
conferir a assinatura). Se um passo seguinte falhar, o site não fica sabendo e a pessoa já viu a
confirmação. Por isso: (a) combine o webhook com um registro direto (`sheets` ou `resend-notify`) e
(b) ligue o fluxo de erro/alertas da plataforma.

### 3.2 HubSpot
1. Marketing › Formulários › crie um formulário com: `email`, `firstname`, `lastname`, `company`, `phone`, `message`.
2. `HUBSPOT_PORTAL_ID` = Hub ID; `HUBSPOT_FORM_GUID` = o GUID que aparece na URL do formulário.
3. (Opcional) Crie as propriedades de contato de texto `echo_perfil`, `echo_objetivo`, `echo_verticais`, `echo_verba`, `echo_tier`, `echo_fila`, `echo_utm_source`, `echo_utm_medium`, `echo_utm_campaign`, **adicione-as ao formulário** (podem ficar ocultas) e defina `HUBSPOT_FIELD_PREFIX=echo_`.
4. Consentimento: o texto exato da caixa de consentimento do site vai em `legalConsentOptions.consent`. `HUBSPOT_SUBSCRIPTION_TYPE_ID` só se quiser registrar a assinatura de "contato individual" — não é newsletter.
5. O briefing completo vai no campo `message`; a página de origem em `context.pageUri`. Não enviamos IP nem o cookie `hutk`.

**Verificar antes de ativar:** (a) se o portal não tiver as configurações de privacidade ligadas, a API pode recusar `legalConsentOptions` — nesse caso use `HUBSPOT_SKIP_CONSENT=true`; (b) propriedades inexistentes ou fora do formulário podem causar erro 400 ou ser ignoradas; (c) portais com hospedagem de dados na UE podem exigir outro host — confirme na documentação "Submit data to a form" do HubSpot.

### 3.3 RD Station Marketing
1. Conta › Integrações › copie a **chave de API** para `RDSTATION_API_KEY`.
2. `RDSTATION_CONVERSION_ID` = nome da conversão (padrão `site-comecar-um-projeto`); use-o como gatilho dos fluxos.
3. Crie os campos personalizados com estes identificadores de API: `cf_perfil`, `cf_objetivo`, `cf_verticais`, `cf_verba`, `cf_tier`, `cf_fila`, `cf_mensagem`. Enquanto não existirem, use `RDSTATION_SKIP_CUSTOM_FIELDS=true`.
4. Enviamos: `email`, `name`, `company_name`, `mobile_phone`, `traffic_source/medium/campaign/value` (dos UTMs) e `legal_bases: [{category:"data_processing", type:"consent", status:"granted"}]`.
5. **Não** enviamos base legal de `communications` nem `available_for_mailing`: o formulário não tem opt-in de newsletter.

**Verificar antes de ativar:** o endpoint usado é `POST https://api.rd.services/platform/conversions?api_key=…` com `event_type: "CONVERSION"`, `event_family: "CDP"`. Confirme na documentação de desenvolvedores do RD Station que ele continua disponível para o seu plano, e se campos `cf_` inexistentes causam erro ou são ignorados. A chave vai na URL: o código nunca registra essa URL em log.

### 3.4 Resend (e-mail)
1. Verifique o domínio de envio no Resend (registros SPF e DKIM no DNS).
2. `RESEND_API_KEY`, `CONTACT_FROM_EMAIL` (ex.: `Echo Digital <site@seudominio.com.br>`).
3. Aviso interno: `CONTACT_NOTIFY_EMAIL` (vários, separados por vírgula). O reply-to é o e-mail do lead.
4. Resposta automática: `CONTACT_AUTOREPLY=true`. Texto curto e fixo, em português. **Não repete nada do que a pessoa digitou** (nome, empresa, mensagem): o endereço é informado pelo visitante e não é verificado, então o e-mail não pode servir para enviar texto de terceiros a qualquer caixa. Só menciona prazo se `CONTACT_REPLY_SLA` estiver definido (ex.: `em até 2 dias úteis`) — defina apenas um prazo que a equipe cumpre.
5. E-mails em texto puro, sem rastreamento de abertura.

**Verificar antes de ativar:** o campo de resposta usado é `reply_to` e o cabeçalho `Idempotency-Key` evita envio duplicado — confirme os dois na referência atual da API do Resend. Sem domínio verificado, o Resend só entrega para o e-mail do dono da conta.

### 3.5 Slack
1. api.slack.com › crie um app › *Incoming Webhooks* › adicione ao canal (ex.: `#leads-site`).
2. `SLACK_WEBHOOK_URL` = a URL gerada.
3. O alerta traz perfil, empresa, objetivo, verba e tier, verticais, fila e os primeiros 280 caracteres da mensagem. **Sem** nome, e-mail ou WhatsApp, a menos que `SLACK_INCLUDE_CONTACT=true`.

Um webhook = um canal. Para um canal por fila, use o caminho webhook + n8n/Make.

### 3.6 Google Sheets
1. Siga o cabeçalho de `automations/google-sheets-apps-script.gs` (colar, definir `ECHO_SHARED_SECRET`, implantar como app da web).
2. `GOOGLE_SHEETS_WEBAPP_URL` = URL terminada em `/exec`; `GOOGLE_SHEETS_SECRET` = mesmo segredo.
3. O script cria a aba `Leads` com cabeçalho, ignora reenvios do mesmo `id` e neutraliza fórmulas.

**Verificar antes de ativar:** o Apps Script responde por redirecionamento e sempre com HTTP 200; por isso o site só aceita o corpo `{"ok":true}`. Teste ao vivo é obrigatório. Restrinja o compartilhamento da planilha a quem atende leads.

### 3.7 Notion
1. notion.so/my-integrations › nova integração interna › copie o token para `NOTION_TOKEN`.
2. Crie o banco com estas propriedades (nome → tipo): `Empresa` → título; `Nome` → texto; `E-mail` → e-mail; `WhatsApp` → telefone; `Perfil`, `Fila`, `Tier`, `Objetivo`, `Verba` → seleção; `Verticais` → seleção múltipla; `Recebido em` → data; `Origem` → texto; `ID` → texto.
3. No banco: ••• › Conexões › adicione a integração. `NOTION_DATABASE_ID` = os 32 caracteres da URL do banco.
4. Nomes diferentes? `NOTION_PROPERTIES={"company":"Conta","tier":"Prioridade"}`; valor `""` omite a propriedade. O briefing completo vai no corpo da página.

**Verificar antes de ativar:** usamos `Notion-Version: 2022-06-28` e `parent.database_id`. Versões mais novas da API mudaram o modelo para "data sources"; se o Notion recusar, confira a referência "Create a page" e ajuste `NOTION_VERSION` (pode ser necessário alterar o `parent` em `lib/connectors/notion.ts`). Propriedade com tipo diferente do listado gera erro 400.

### 3.8 Airtable
1. Crie a tabela com as colunas: `ID`, `Recebido em`, `Fonte`, `Fila`, `Tier`, `Perfil`, `Nome`, `Empresa`, `E-mail`, `WhatsApp`, `Objetivo`, `Verba`, `Verticais` (seleção múltipla), `Mensagem` (texto longo), `Consentimento`, `UTM source`, `UTM medium`, `UTM campaign`, `Referrer`, `Página`.
2. airtable.com/create/tokens › token com escopo `data.records:write` e acesso só a essa base → `AIRTABLE_TOKEN`.
3. `AIRTABLE_BASE_ID` (começa com `app`) e `AIRTABLE_TABLE` (nome ou `tbl…`).
4. Nomes diferentes? `AIRTABLE_FIELDS={"company":"Conta"}`; valor `""` omite a coluna.

**Verificar antes de ativar:** coluna inexistente gera erro 422 (o Airtable não cria colunas; `typecast` cria só opções de seleção).

## 4. Payload do webhook (referência)

`POST` com `Content-Type: application/json`. Cabeçalhos: `X-Echo-Event: lead.created`,
`X-Echo-Delivery: <id>`, e, com segredo, `X-Echo-Timestamp` e `X-Echo-Signature`.

| Campo | Tipo | Descrição |
|---|---|---|
| `version` | número | Versão do formato. Hoje `1`. |
| `event` | texto | Sempre `lead.created`. |
| `id` | texto | UUID do envio. Use para evitar duplicidade. |
| `receivedAt` | texto | Data e hora ISO 8601 (UTC). |
| `source` | texto | Sempre `website`. |
| `routing.queue` | texto | `marcas`, `creators`, `sports` ou `negocios`. |
| `routing.tier` | texto | `A`, `B`, `C` ou `unknown` (regra na seção 1). |
| `audience` | texto | `marca`, `creator`, `esporte` ou `negocios`. |
| `audienceLabel` | texto | Rótulo do formulário, ex.: "Sou marca". |
| `verticals` | lista | Ids das verticais de interesse (pode ser vazia). |
| `verticalNames` | lista | Nomes oficiais das verticais, na mesma ordem. |
| `goal` | texto | Objetivo principal escolhido. |
| `budget` | texto | Faixa de verba mensal declarada, ou vazio. |
| `name` | texto | Nome. |
| `company` | texto | Empresa ou @ do perfil. |
| `email` | texto | E-mail em minúsculas. |
| `whatsapp` | texto | Como digitado, ou vazio. |
| `whatsappE164` | texto | Só dígitos, com 55 quando for DDD + número; ou vazio. |
| `message` | texto | Mensagem (até 2000 caracteres). |
| `consent` | booleano | Sempre `true` (sem consentimento o envio é recusado). |
| `consentText` | texto | Frase exata exibida ao lado da caixa de consentimento. |
| `briefing` | texto | Briefing formatado em texto puro (o mesmo que a pessoa pode copiar). |
| `meta.utm_source` … `meta.utm_content` | texto | Parâmetros UTM da URL, quando existem. |
| `meta.referrer` | texto | Apenas o domínio de origem (nunca a URL completa). |
| `meta.landing` | texto | Caminho da página onde o formulário foi enviado. |
| `pageUri` | texto | URL absoluta dessa página. |

Não coletamos IP, cookies, identificadores de navegador nem geolocalização.

## 5. Verificar a assinatura

`X-Echo-Signature` = `sha256=` + HMAC-SHA256 em hexadecimal de `<X-Echo-Timestamp>.<corpo bruto>`,
com `CONTACT_WEBHOOK_SECRET` como chave. Recuse se o timestamp tiver mais de 5 minutos.

```js
// Node.js — use o corpo BRUTO (texto), antes de qualquer JSON.parse
const crypto = require("node:crypto");

function assinaturaValida(secret, timestamp, rawBody, signature) {
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const esperado = "sha256=" + crypto.createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const a = Buffer.from(esperado), b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
```

Plataformas que só entregam o JSON já interpretado (n8n, Make sem pass-through): o corpo é gerado
com `JSON.stringify` sem espaços, então `JSON.stringify(corpo)` reproduz o texto original (coberto por
teste). Se a plataforma reordenar chaves, use o corpo bruto.

## 6. Arquivos prontos em `automations/`

| Arquivo | O que é |
|---|---|
| `google-sheets-apps-script.gs` | Script do conector Google Sheets (inclui `deleteByEmail` para pedidos de exclusão). |
| `n8n-lead-intake.workflow.json` | Fluxo n8n: Webhook → assinatura → roteamento por fila → contato no CRM → alerta Slack → planilha → resposta automática → espera 24 h → lembrete se não houver responsável. |
| `make-zapier-recipe.md` | Passo a passo e mapeamento de campos para Make e Zapier. |

**n8n — como importar:** Workflows › Import from File. Depois: (1) variáveis de ambiente do n8n
`ECHO_WEBHOOK_SECRET`, `SLACK_WEBHOOK_DEFAULT` (e, se quiser, `SLACK_WEBHOOK_MARCAS`, `_CREATORS`,
`_SPORTS`, `_NEGOCIOS`), `GOOGLE_SHEETS_WEBAPP_URL`, `GOOGLE_SHEETS_SECRET`, `CONTACT_FROM_EMAIL`,
`CONTACT_NOTIFY_EMAIL`; (2) credenciais *Header Auth* nos nós do HubSpot e do Resend; (3) copie a
*Production URL* do nó Webhook para `CONTACT_WEBHOOK_URL`; (4) ative o fluxo.

**Verificar antes de ativar (n8n):** o arquivo foi escrito à mão e validado apenas como JSON — **não
foi importado em uma instância n8n**. Versões de nós mudam; abra cada nó depois de importar e corrija
o que o editor apontar. No n8n Cloud o acesso a `$env` pode estar bloqueado: troque por credenciais
ou *Variables*. Os nós de CRM assumem HubSpot (upsert em lote por e-mail e propriedades `echo_*`);
para RD Station, substitua pelo POST de conversão da seção 3.3. As receitas de Make e Zapier também
não foram executadas: confira a função `sha256` com chave (Make) e o módulo `crypto` no Code by Zapier.

## 7. Automações sugeridas (por prioridade)

| # | Automação | Gatilho → ações | Dono | Valor | Estado |
|---|---|---|---|---|---|
| 1 | **Alerta imediato + prazo de atendimento** | Briefing aceito → mensagem no canal da fila → cronômetro de 24 h | Comercial | Primeiro retorno rápido, sem depender de alguém olhar o CRM | Alerta: pronto (`slack`). Cronômetro: fluxo n8n |
| 2 | **Contato no CRM com estágio e tier** | Briefing aceito → criar/atualizar contato por e-mail → estágio pela fila (marca/negócios: lead comercial; creator: candidatura; esporte: Echo Sports) → tier pela verba | Comercial / Operações | Funil organizado desde o primeiro contato, sem digitação | Criação: pronto (`hubspot`, `rdstation`). Estágios: regra no CRM ou no fluxo |
| 3 | **Resposta automática de confirmação** | Briefing aceito → e-mail curto e fixo para a pessoa | Atendimento | Confirma o recebimento e reduz reenvios | Pronto (`resend-autoreply`) |
| 4 | **Registro de segurança** | Briefing aceito → linha no Google Sheets ou página no Notion | Operações | Nada se perde se o CRM falhar; base para relatórios | Pronto (`sheets`, `notion`, `airtable`) |
| 5 | **Roteamento para a caixa certa** | `routing.queue` → responsável, canal e e-mail da fila | Coordenação | Creator não cai no comercial de marcas e vice-versa | Campo pronto; regra no CRM ou no fluxo |
| 6 | **Lembrete de 24 h sem responsável** | 24 h depois → contato sem dono no CRM? → lembrete no Slack | Coordenação | Nenhum briefing esquecido | Fluxo n8n / receita Make-Zapier |
| 7 | **Resumo semanal por vertical** | Segunda de manhã → ler a planilha → contagem por vertical, fila e tier → Slack ou e-mail | Direção | Enxergar demanda por vertical | A montar (agendamento na plataforma) |
| 8 | **Relatório de atribuição por UTM** | Mensal → agrupar por `utm_source`/`utm_campaign` → cruzar com negócios fechados no CRM | Marketing | Saber quais canais trazem briefing qualificado | Dados prontos; relatório a montar |
| 9 | **Pipeline de candidaturas de creators** | `queue = creators` → quadro no Notion/Airtable (Recebido → Em análise → Conversa → Retorno dado) | Time de creators | Toda candidatura recebe retorno, mesmo negativo | Dados prontos; quadro a montar |
| 10 | **Newsletter** | — | Marketing | — | **Não implementado, de propósito** |
| 11 | **Aviso por WhatsApp** | Briefing aceito → mensagem-modelo aprovada via BSP oficial | Atendimento | Canal preferido de muita gente no Brasil | **Não implementado**; etapa posterior |

**Por que não há opt-in de newsletter.** O consentimento do formulário diz: "use estes dados apenas
para responder ao meu contato". Pela LGPD, a finalidade é específica; usar o mesmo aceite para
e-mail marketing seria desvio de finalidade. Para newsletter é preciso uma caixa separada, desmarcada
por padrão, com texto próprio, e só então enviar base legal de `communications` ao RD/HubSpot.

**Por que o WhatsApp fica para depois.** Envio automatizado exige a WhatsApp Business Platform por
um provedor oficial (BSP), modelos de mensagem aprovados e opt-in específico para o canal. Ferramentas
não oficiais arriscam o bloqueio do número. Enquanto isso, o WhatsApp informado vai para o CRM e a
equipe chama manualmente.

## 8. LGPD

- **Base legal:** consentimento (art. 7º, I), colhido na caixa obrigatória do formulário. O texto exato viaja com o lead (`consentText`): é gravado no HubSpot (comunicação de consentimento), enviado no payload do webhook, incluído no e-mail interno (`resend-notify`) e no corpo da página do Notion. O RD Station recebe a base legal (`consent`, `data_processing`) sem a frase; Sheets e Airtable recebem a coluna `Consentimento` (sim/não).
- **Finalidade:** responder ao contato e conduzir a conversa comercial que ele iniciou. Nada de listas de marketing.
- **Minimização:** só os campos do formulário, UTMs, domínio de origem e caminho da página. O IP é usado apenas em memória, de forma transitória, pelo limite de envios — não é gravado nem enviado a nenhum conector. Sem cookies ou identificadores. O Slack não recebe dados de contato por padrão.
- **Operadores:** cada conector ligado é um operador (RD Station, HubSpot, Resend, Slack, Google, Notion, Airtable, Zapier/Make/n8n). Mantenha a lista da página `/privacidade` igual à dos conectores realmente ativos, tenha contrato/DPA com cada um e considere que vários processam dados fora do Brasil (transferência internacional).
- **Retenção:** defina um prazo (sugestão: 12 meses sem negócio em andamento) e aplique em **todos** os destinos — CRM, planilha, Notion/Airtable, caixa de e-mail, histórico do Slack e histórico de execuções da plataforma de automação (configure para não guardar dados das execuções).
- **Pedidos do titular** (acesso, correção, exclusão): busque pelo e-mail em cada destino ativo. Na planilha, `deleteByEmail("pessoa@dominio.com")` no editor do Apps Script. Registre a data do atendimento. Prazo de referência: 15 dias.
- **Segredos:** só em variáveis de ambiente do servidor; nunca com prefixo `NEXT_PUBLIC_`; troque-os quando alguém com acesso sair da equipe.

## 9. Verificar antes de ativar (lista)

- [ ] Escolhi **um** caminho por destino (conector direto **ou** fluxo via webhook), sem duplicar.
- [ ] Há pelo menos dois sistemas de registro ligados (ex.: CRM + planilha ou e-mail).
- [ ] Variáveis definidas no ambiente de produção e novo deploy feito.
- [ ] `GET /api/contact/health` lista os conectores esperados.
- [ ] Enviei um briefing real com `?utm_source=teste` e conferi **cada** destino: campos certos, acentos, tier, fila, UTM.
- [ ] O log mostra `[contact] ok …` com todos os conectores em `ok`; investiguei qualquer `http_4xx`.
- [ ] HubSpot: consentimento aceito pela API; propriedades `echo_*` preenchidas (se usadas).
- [ ] RD Station: conversão apareceu no lead com os campos `cf_*` e a base legal de tratamento de dados.
- [ ] Resend: domínio verificado; aviso chegou com reply-to do lead; resposta automática chegou uma única vez e fora do spam.
- [ ] Slack: alerta no canal certo, sem dados de contato (ou com, se decidido).
- [ ] Sheets: linha criada; reenvio com o mesmo `id` não duplica; planilha com acesso restrito.
- [ ] Webhook: assinatura conferida no destino; segredo errado é recusado.
- [ ] Notion / Airtable: tipos de propriedade e nomes de coluna conferem.
- [ ] Página `/privacidade` lista exatamente os operadores ativos.
- [ ] Prazo de retenção definido e responsável por pedidos de titulares nomeado.
- [ ] Dados de teste apagados de todos os destinos.

## 10. Testes

```
npm test
```

Roda `tests/connectors.test.ts` e `tests/route.test.ts` com o executor nativo do Node 22 (sem
dependências novas; `tests/loader.mjs` resolve os imports TypeScript). Cobre: regras de tier e fila,
requisição de cada conector, assinatura HMAC, política de sucesso, falhas 4xx/5xx/rede/tempo
esgotado sem exceção, redirecionamento 301 como falha (e `redirect: follow` só no Sheets), resposta
automática sem texto do visitante, prova de consentimento no e-mail interno e no Notion, cortes que não
quebram emoji, e a rota `/api/contact` (422 incluindo e-mail em forma de lista e objetivo/verba fora da
lista, 429 pelo salto mais próximo, 400 por tamanho em bytes / content-type / cross-site, honeypot, 503, 502, 200).
