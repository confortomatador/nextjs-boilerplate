# Receita Make / Zapier — entrada de leads do site

Os formatos de exportação do Make (blueprint) e do Zapier são presos à conta e às conexões de quem
exporta. Por isso este arquivo descreve os passos e os mapeamentos de campo, em vez de simular um
arquivo de exportação. Tempo estimado: 40 a 60 minutos.

Antes de começar: defina `CONTACT_WEBHOOK_URL` (e `CONTACT_WEBHOOK_SECRET`) no site e envie um
briefing de teste para que a plataforma "aprenda" a estrutura. Os nomes dos campos abaixo são os do
payload descrito em `docs/AUTOMATIONS.md` (seção "Payload do webhook").

Se o cenário abaixo cuidar de CRM, Slack, planilha e e-mail, deixe os conectores diretos
correspondentes do site desligados (variáveis vazias), para não duplicar registros e mensagens.

## Make (cenário)

| # | Módulo | Configuração |
|---|--------|--------------|
| 1 | **Webhooks › Custom webhook** | Crie o webhook, copie a URL para `CONTACT_WEBHOOK_URL`. Em *Advanced settings*, ligue **Get request headers** e **JSON pass-through** (o corpo chega como texto bruto, necessário para conferir a assinatura). |
| 2 | **JSON › Parse JSON** | *JSON string* = corpo bruto do módulo 1. Só é necessário se o pass-through estiver ligado. |
| 3 | **Tools › Set variable** `assinatura` | `sha256=` + `sha256( {{timestamp}}.{{corpo bruto}} ; "hex" ; {{segredo}} )`. A função `sha256(texto; codificação; chave)` do Make calcula HMAC quando recebe a chave. `timestamp` = cabeçalho `x-echo-timestamp`. Guarde o segredo em uma variável do cenário ou da organização, não no texto do módulo. |
| 4 | **Filtro** depois do módulo 3 | `assinatura` *Equal to* cabeçalho `x-echo-signature`. Acrescente: `now - timestamp < 300` segundos. Sem passar no filtro, o cenário para. |
| 5 | **Router** com 4 rotas | Filtro de cada rota: `routing.queue` = `marcas` / `creators` / `sports` / `negocios`. Em cada rota, um **Set multiple variables** com `estagio`, `canalSlack` e `responsavel`. |
| 6 | **HubSpot CRM › Create/Update a Contact** (ou **RD Station › Create Conversion**) | Chave: `email`. Mapeie: `firstname` = primeira palavra de `name`; `lastname` = resto; `company` = `company`; `phone` = `+` + `whatsappE164`; `lifecyclestage` = `estagio`; propriedades `echo_perfil` = `audienceLabel`, `echo_fila` = `routing.queue`, `echo_tier` = `routing.tier`, `echo_objetivo` = `goal`, `echo_verba` = `budget`, `echo_verticais` = `join(verticalNames; ", ")`. |
| 7 | **Slack › Create a Message** | Canal = `canalSlack`. Texto: `Novo briefing ({{routing.queue}}, tier {{routing.tier}}) — {{company}}` + linha com `audienceLabel`, `goal`, `budget`. Não inclua e-mail nem WhatsApp. |
| 8 | **Google Sheets › Add a Row** | Colunas na ordem: `receivedAt`, `id`, `routing.queue`, `routing.tier`, `audienceLabel`, `name`, `company`, `email`, `whatsappE164`, `goal`, `budget`, `verticalNames`, `message`, `meta.utm_source`, `meta.utm_medium`, `meta.utm_campaign`, `meta.referrer`, `meta.landing`. |
| 9 | **Email / Gmail / Resend (HTTP) › Send an Email** | Para = `email`. Assunto: `Recebemos seu briefing — Echo Digital`. Corpo: saudação + `briefing`. Não prometa prazo que a equipe não cumpre. Se este módulo existir, mantenha `CONTACT_AUTOREPLY=false` no site. |
| 10 | **Tools › Sleep** não serve (máx. 300 s). Use um **segundo cenário agendado** | A cada hora: **HubSpot › Search for CRM Objects** — contatos com `createdate` entre 24 h e 25 h atrás, `hubspot_owner_id` *is unknown* e `echo_fila` *is known* → **Slack › Create a Message** com o lembrete. |

Tratamento de erro: no módulo 6, adicione um *error handler* **Resume** para que falha no CRM não
impeça o registro na planilha; ative as notificações de erro do cenário.

## Zapier (Zap)

| # | Passo | Configuração |
|---|-------|--------------|
| 1 | **Webhooks by Zapier › Catch Raw Hook** | Use *Catch Raw Hook* (não *Catch Hook*): só ele entrega cabeçalhos e corpo bruto, necessários para a assinatura. Copie a URL para `CONTACT_WEBHOOK_URL`. |
| 2 | **Code by Zapier › Run JavaScript** | Entradas: `raw` = corpo bruto, `ts` = cabeçalho `X-Echo-Timestamp`, `sig` = cabeçalho `X-Echo-Signature`, `secret` = o segredo. Código: o trecho "Node.js" da seção "Verificar a assinatura" de `docs/AUTOMATIONS.md`; retorne `{ valid, ...JSON.parse(raw) }` achatando `routing` e `meta`. |
| 3 | **Filter by Zapier** | Continua só se `valid` for `true`. |
| 4 | **Paths by Zapier** | Um caminho por `routing.queue` (marcas, creators, sports, negocios). Sem o plano com Paths: use **Formatter › Utilities › Lookup Table** para transformar a fila em `estagio`, `canalSlack` e `responsavel` e siga em linha reta. |
| 5 | **HubSpot › Create or Update Contact** (ou **RD Station › Create Conversion**) | Mesmos mapeamentos do módulo 6 do Make. |
| 6 | **Slack › Send Channel Message** | Mesmo texto do módulo 7 do Make. |
| 7 | **Google Sheets › Create Spreadsheet Row** | Mesmas colunas do módulo 8 do Make. |
| 8 | **Email by Zapier / Gmail › Send Email** | Mesma resposta automática do módulo 9 do Make. |
| 9 | **Delay by Zapier › Delay For** 24 horas | — |
| 10 | **HubSpot › Find Contact** por e-mail | Recupere `hubspot_owner_id`. |
| 11 | **Filter** → **Slack › Send Channel Message** | Só continua se `hubspot_owner_id` *does not exist*. Mensagem de lembrete com `company`, `routing.queue`, `id`. |

## Conferência depois de montar

1. Envie um briefing real pelo site com `?utm_source=teste` na URL.
2. Confira: contato no CRM com estágio e tier corretos; alerta no canal certo; linha na planilha com
   o UTM; resposta automática recebida uma única vez.
3. Altere um caractere do segredo na plataforma e reenvie: o fluxo deve parar no filtro da assinatura.
4. Apague os dados de teste do CRM e da planilha.
