/**
 * Sort — ligação com a planilha do Google (cole em Extensões › Apps Script e implante como App da Web).
 * O Sort lê a base desta planilha e grava aqui cada categorização, na hora.
 * Usa a aba chamada "base"; se não houver, a aba com mais linhas.
 */

function doGet(e) {
  return responder_(function () {
    var aba = abaBase_(e && e.parameter && e.parameter.aba);
    var valores = aba.getDataRange().getDisplayValues();
    var colunas = (valores.shift() || []).map(function (c) { return String(c).trim(); });
    return { ok: true, planilha: SpreadsheetApp.getActive().getName(), aba: aba.getName(), colunas: colunas, linhas: valores };
  });
}

// Corpo: { aba, colunas: [...], alteracoes: [ { linha: 0, valores: { coluna: "valor", ... } }, ... ] }  (linha 0 = primeira linha de dados)
function doPost(e) {
  return responder_(function () {
    var pedido = JSON.parse(e.postData.contents);
    var trava = LockService.getScriptLock();
    trava.waitLock(30000);
    try {
      var aba = abaBase_(pedido.aba);
      var largura = Math.max(aba.getLastColumn(), 1);
      var cabecalho = aba.getRange(1, 1, 1, largura).getDisplayValues()[0].map(function (c) { return String(c).trim(); });
      // Colunas novas (ator ou categoria incluídos no Sort) entram no cabeçalho na hora, mesmo vazias
      (pedido.colunas || []).forEach(function (col) {
        if (col && cabecalho.indexOf(col) < 0) { cabecalho.push(col); aba.getRange(1, cabecalho.length).setValue(col); }
      });
      var porColuna = {};
      (pedido.alteracoes || []).forEach(function (alt) {
        Object.keys(alt.valores || {}).forEach(function (col) {
          if (cabecalho.indexOf(col) < 0) { cabecalho.push(col); aba.getRange(1, cabecalho.length).setValue(col); }
          (porColuna[col] = porColuna[col] || []).push({ linha: Number(alt.linha) + 2, valor: String(alt.valores[col] == null ? "" : alt.valores[col]) });
        });
      });
      Object.keys(porColuna).forEach(function (col) {
        var c = cabecalho.indexOf(col) + 1, itens = porColuna[col];
        var ini = Math.min.apply(null, itens.map(function (x) { return x.linha; }));
        var fim = Math.max.apply(null, itens.map(function (x) { return x.linha; }));
        var faixa = aba.getRange(ini, c, fim - ini + 1, 1);
        var bloco = faixa.getDisplayValues();
        itens.forEach(function (x) { bloco[x.linha - ini][0] = x.valor; });
        faixa.setNumberFormat("@").setValues(bloco);   // texto puro: datas e "Não" ficam como estão
      });
      SpreadsheetApp.flush();
      return { ok: true, gravadas: (pedido.alteracoes || []).length };
    } finally {
      trava.releaseLock();
    }
  });
}

function abaBase_(nome) {
  var abas = SpreadsheetApp.getActive().getSheets();
  var achada = abas.filter(function (a) { return a.getName().toLowerCase() === String(nome || "base").toLowerCase(); })[0];
  return achada || abas.slice().sort(function (a, b) { return b.getLastRow() - a.getLastRow(); })[0];
}

function responder_(fn) {
  var r;
  try { r = fn(); } catch (err) { r = { ok: false, erro: String(err && err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
