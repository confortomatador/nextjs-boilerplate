/**
 * Echo Digital — registro de leads do site em uma planilha Google.
 *
 * COMO INSTALAR
 * 1. Crie uma planilha. Menu Extensões > Apps Script. Apague o conteúdo e cole este arquivo.
 * 2. Configurações do projeto (engrenagem) > Propriedades do script > adicione
 *      ECHO_SHARED_SECRET = <mesmo valor de GOOGLE_SHEETS_SECRET no site>
 * 3. Implantar > Nova implantação > tipo "App da Web".
 *      Executar como: Eu    ·    Quem pode acessar: Qualquer pessoa
 *    (o acesso é público porque o site não tem conta Google; quem protege é o segredo.)
 * 4. Copie a URL terminada em /exec para GOOGLE_SHEETS_WEBAPP_URL.
 * 5. A cada alteração no código: Implantar > Gerenciar implantações > editar > Nova versão.
 *
 * O site envia: { "secret": "...", "row": { id, receivedAt, source, queue, tier, ... } }
 * O script responde sempre HTTP 200; o site só considera sucesso quando o corpo é {"ok":true}.
 */

var SHEET_NAME = "Leads";

// Ordem das colunas. Chaves desconhecidas enviadas pelo site são ignoradas.
var COLUMNS = [
  "receivedAt", "id", "queue", "tier", "audienceLabel", "name", "company", "email", "whatsapp",
  "goal", "budget", "verticals", "message", "consent",
  "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "referrer", "landing", "source"
];

function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var secret = PropertiesService.getScriptProperties().getProperty("ECHO_SHARED_SECRET");
    if (!secret || !safeEqual_(String(data.secret || ""), secret)) return json_({ ok: false, error: "unauthorized" });

    var row = data.row;
    if (!row || typeof row !== "object") return json_({ ok: false, error: "bad_request" });

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var sheet = getSheet_();
      // Idempotência: não grava duas vezes o mesmo id (reenvios).
      if (row.id && sheet.getLastRow() > 1) {
        var idCol = COLUMNS.indexOf("id") + 1;
        var found = sheet.getRange(2, idCol, sheet.getLastRow() - 1, 1).createTextFinder(String(row.id)).matchEntireCell(true).findNext();
        if (found) return json_({ ok: true, duplicate: true });
      }
      sheet.appendRow(COLUMNS.map(function (key) { return text_(row[key]); }));
    } finally {
      lock.releaseLock();
    }
    return json_({ ok: true });
  } catch (err) {
    // Não devolve detalhes do erro nem dados do lead.
    return json_({ ok: false, error: "exception" });
  }
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(COLUMNS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// Texto seguro para planilha: um valor começando com = + - @ seria interpretado como fórmula.
function text_(value) {
  var s = value === null || value === undefined ? "" : String(value).slice(0, 5000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

// Comparação em tempo constante.
function safeEqual_(a, b) {
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** LGPD — pedido de exclusão: rode manualmente no editor informando o e-mail. */
function deleteByEmail(email) {
  var sheet = getSheet_();
  var col = COLUMNS.indexOf("email") + 1;
  var target = String(email || "").trim().toLowerCase();
  if (!target) return 0;
  var removed = 0;
  for (var r = sheet.getLastRow(); r >= 2; r--) {
    if (String(sheet.getRange(r, col).getValue()).trim().toLowerCase() === target) {
      sheet.deleteRow(r);
      removed++;
    }
  }
  return removed;
}
