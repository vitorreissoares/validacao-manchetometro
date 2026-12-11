/**
 * VALIDAÇÃO MANCHETÔMETRO — Google Apps Script
 *
 * Fica dentro de uma Planilha Google (no seu Drive). A planilha guarda os
 * textos (aba "base") e as orientações (aba "orientacoes"); o link do
 * "App da Web" abre o ambiente de categorização para quantos pesquisadores
 * forem necessários, ao mesmo tempo. Cada texto fica reservado para quem o
 * abriu, para que duas pessoas nunca categorizem o mesmo texto ao mesmo tempo.
 *
 * Adaptado do validador compartilhado do projeto Radar.
 */


/* ---------------------------------------------------------
   Configuração (ajuste aqui, se precisar)
   --------------------------------------------------------- */

// Código de acesso pedido na entrada. Deixe '' para não pedir código.
const CODIGO_ACESSO = '';

const ABA_BASE = 'base';
const ABA_ORIENTACOES = 'orientacoes';
const RESERVA_MINUTOS = 20; // tempo que um texto fica reservado para quem o abriu

// Cada objeto da análise: uma pergunta de presença (Sim/Não) e, se presente, a valência.
// "presente" e "valencia" são os nomes das colunas na aba base.
const OBJETOS = [
  { id: 'bolsonaro', nome: 'Jair Bolsonaro', pergunta: 'Jair Bolsonaro está presente no texto?',
    presente: 'bolsonaro_presente', valencia: 'bolsonaro_valencia' },
  { id: 'gf', nome: 'Governo Federal', pergunta: 'O Governo Federal está presente no texto?',
    presente: 'gf_presente', valencia: 'gf_valencia' }
];

// Opções de valência, na ordem em que aparecem. "dica" aparece ao passar o mouse.
const VALENCIAS = [
  { valor: 'Favorável',   cor: '#087443', dica: 'O texto avalia positivamente o objeto' },
  { valor: 'Neutra',      cor: '#475467', dica: 'O texto menciona o objeto sem avaliá-lo' },
  { valor: 'Contrária',   cor: '#b42318', dica: 'O texto avalia negativamente o objeto' },
  { valor: 'Ambivalente', cor: '#b54708', dica: 'O texto traz avaliações positivas e negativas sem que uma predomine' }
];

const SIM = 'Sim';
const NAO = 'Não';

// Colunas de controle que o validador acrescenta à aba base, se faltarem
const CONTROLE = ['avaliador', 'categorizado_em', 'reservado_por', 'reservado_em'];
const COLUNAS_CATEGORIZACAO = OBJETOS.flatMap(o => [o.presente, o.valencia]).concat(['duvida', 'observacoes']);


/* ---------------------------------------------------------
   Menu da planilha e App da Web
   --------------------------------------------------------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Validador')
    .addItem('Preparar planilha', 'prepararPlanilha')
    .addItem('Ver andamento', 'mostrarAndamento')
    .addSeparator()
    .addItem('Liberar todas as reservas', 'liberarReservas')
    .addToUi();
}

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Validador')
    .setTitle('Validação Manchetômetro')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}


/* ---------------------------------------------------------
   Funções chamadas pela página (google.script.run)
   --------------------------------------------------------- */

// Primeira chamada da página: confere o código e devolve a configuração
function entrar(codigo, avaliador) {
  conferirCodigo_(codigo);
  avaliador = nome_(avaliador);
  return {
    objetos: OBJETOS.map(o => ({ id: o.id, nome: o.nome, pergunta: o.pergunta })),
    valencias: VALENCIAS,
    orientacoes: lerOrientacoes_(),
    progresso: contar_(lerLinhas_().linhas, avaliador)
  };
}

function pedeCodigo() {
  return CODIGO_ACESSO !== '';
}

// Entrega o próximo texto pendente e o reserva para o avaliador.
// pular: ids que a pessoa pulou nesta sessão (ficam para o fim da fila dela).
function proximoTexto(codigo, avaliador, pular) {
  conferirCodigo_(codigo);
  avaliador = nome_(avaliador);
  pular = new Set((pular || []).map(String));
  return comTrava_(() => {
    const { linhas, col, aba } = lerLinhas_();
    const agora = new Date();
    const livre = l => {
      if (l.categorizado_em) return false;
      if (!l.reservado_por || l.reservado_por === avaliador) return true;
      const quando = new Date(l.reservado_em);
      return isNaN(quando) || agora - quando > RESERVA_MINUTOS * 60 * 1000;
    };
    const texto =
      linhas.find(l => !l.categorizado_em && l.reservado_por === avaliador && !pular.has(l.id_texto)) ||
      linhas.find(l => livre(l) && !pular.has(l.id_texto)) ||
      linhas.find(livre); // se só restaram os pulados, eles voltam

    if (texto) {
      aba.getRange(texto._linha, col.reservado_por, 1, 2).setValues([[avaliador, carimbo_(agora)]]);
    }
    return { texto: texto ? publico_(texto) : null, progresso: contar_(linhas, avaliador) };
  });
}

// Abre um texto específico (para revisar uma categorização já feita)
function abrirTexto(codigo, avaliador, id) {
  conferirCodigo_(codigo);
  avaliador = nome_(avaliador);
  const l = lerLinhas_().linhas.find(x => x.id_texto === String(id));
  if (!l) throw new Error('Texto não encontrado: ' + id);
  return publico_(l);
}

// respostas: { bolsonaro: {presente:'Sim', valencia:'Contrária'}, gf: {...}, duvida: true, observacoes: '...' }
function salvarCategorizacao(codigo, avaliador, id, respostas) {
  conferirCodigo_(codigo);
  avaliador = nome_(avaliador);
  const valores = validarRespostas_(respostas || {});
  return comTrava_(() => {
    const { linhas, col, aba } = lerLinhas_();
    const l = linhas.find(x => x.id_texto === String(id));
    if (!l) throw new Error('Texto não encontrado: ' + id);
    if (l.categorizado_em && l.avaliador && l.avaliador !== avaliador) {
      throw new Error('Este texto já foi categorizado por ' + l.avaliador + '.');
    }
    Object.keys(valores).forEach(c => aba.getRange(l._linha, col[c]).setValue(texto_(valores[c])));
    aba.getRange(l._linha, col.avaliador).setValue(texto_(avaliador));
    aba.getRange(l._linha, col.categorizado_em).setValue(carimbo_(new Date()));
    aba.getRange(l._linha, col.reservado_por, 1, 2).setValues([['', '']]);
    Object.assign(l, valores, { avaliador: avaliador, categorizado_em: 'agora' });
    return contar_(linhas, avaliador);
  });
}

// Devolve a reserva de um texto (quando a pessoa pula ou sai)
function liberarTexto(codigo, avaliador, id) {
  conferirCodigo_(codigo);
  avaliador = nome_(avaliador);
  comTrava_(() => {
    const { linhas, col, aba } = lerLinhas_();
    const l = linhas.find(x => x.id_texto === String(id));
    if (l && !l.categorizado_em && l.reservado_por === avaliador) {
      aba.getRange(l._linha, col.reservado_por, 1, 2).setValues([['', '']]);
    }
  });
  return true;
}

// Textos já categorizados pelo avaliador, do mais recente ao mais antigo
function meusTextos(codigo, avaliador) {
  conferirCodigo_(codigo);
  avaliador = nome_(avaliador);
  return lerLinhas_().linhas
    .filter(l => l.categorizado_em && l.avaliador === avaliador)
    .sort((a, b) => String(b.categorizado_em).localeCompare(String(a.categorizado_em)))
    .map(publico_);
}


/* ---------------------------------------------------------
   Itens do menu "Validador"
   --------------------------------------------------------- */

function prepararPlanilha() {
  const planilha = SpreadsheetApp.getActiveSpreadsheet();
  const ui = SpreadsheetApp.getUi();
  if (!planilha.getSheetByName(ABA_BASE)) {
    ui.alert('Aba "' + ABA_BASE + '" não encontrada',
      'Importe o arquivo base.csv (Arquivo → Importar → Fazer upload → "Inserir nova página") ' +
      'e renomeie a nova aba para "' + ABA_BASE + '". Depois rode "Preparar planilha" de novo.',
      ui.ButtonSet.OK);
    return;
  }
  const { aba, col } = lerLinhas_();
  const n = Math.max(aba.getMaxRows() - 1, 1);

  // Listas suspensas nas colunas de categorização, para edições feitas direto na planilha
  const lista = vals => SpreadsheetApp.newDataValidation().requireValueInList(vals, true).setAllowInvalid(false).build();
  OBJETOS.forEach(o => {
    aba.getRange(2, col[o.presente], n).setDataValidation(lista([SIM, NAO]));
    aba.getRange(2, col[o.valencia], n).setDataValidation(lista(VALENCIAS.map(v => v.valor)));
  });
  aba.getRange(2, col.duvida, n).setDataValidation(lista([SIM]));
  aba.setFrozenRows(1);
  aba.getRange(1, 1, 1, aba.getLastColumn()).setFontWeight('bold');

  if (!planilha.getSheetByName(ABA_ORIENTACOES)) {
    const o = planilha.insertSheet(ABA_ORIENTACOES);
    o.getRange(1, 1, MODELO_ORIENTACOES.length, 2).setValues(MODELO_ORIENTACOES);
    o.setColumnWidth(1, 220).setColumnWidth(2, 640);
    o.getRange('A:B').setWrap(true).setVerticalAlignment('top');
  }
  ui.alert('Planilha pronta',
    'A aba "' + ABA_BASE + '" tem ' + lerLinhas_().linhas.length + ' textos. ' +
    'Confira a aba "' + ABA_ORIENTACOES + '": o que estiver nela aparece ao lado de cada texto no validador.',
    ui.ButtonSet.OK);
}

function mostrarAndamento() {
  const p = contar_(lerLinhas_().linhas);
  const pessoas = Object.keys(p.avaliadores).sort()
    .map(a => '• ' + a + ': ' + p.avaliadores[a]).join('\n') || '(ninguém ainda)';
  SpreadsheetApp.getUi().alert('Andamento',
    p.feitas + ' de ' + p.total + ' textos categorizados (' + p.duvidas + ' com dúvida).\n\n' + pessoas,
    SpreadsheetApp.getUi().ButtonSet.OK);
}

function liberarReservas() {
  comTrava_(() => {
    const { aba, col, linhas } = lerLinhas_();
    if (linhas.length) aba.getRange(2, col.reservado_por, linhas.length, 2).clearContent();
  });
  SpreadsheetApp.getUi().alert('Todas as reservas foram liberadas.');
}


/* ---------------------------------------------------------
   Auxiliares
   --------------------------------------------------------- */

function conferirCodigo_(codigo) {
  if (CODIGO_ACESSO !== '' && String(codigo || '') !== CODIGO_ACESSO) {
    throw new Error('Código de acesso incorreto.');
  }
}

function nome_(avaliador) {
  const s = String(avaliador || '').trim().replace(/\s+/g, ' ').slice(0, 80);
  if (!s) throw new Error('Informe seu nome.');
  return s;
}

function comTrava_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

// Confere as respostas e as converte para os valores das colunas
function validarRespostas_(r) {
  const valores = {};
  const nomesValencia = VALENCIAS.map(v => v.valor);
  OBJETOS.forEach(o => {
    const resp = r[o.id] || {};
    if (resp.presente !== SIM && resp.presente !== NAO) {
      throw new Error('Responda se ' + o.nome + ' está presente no texto.');
    }
    if (resp.presente === SIM && nomesValencia.indexOf(resp.valencia) < 0) {
      throw new Error('Escolha a valência para ' + o.nome + '.');
    }
    valores[o.presente] = resp.presente;
    valores[o.valencia] = resp.presente === SIM ? resp.valencia : '';
  });
  valores.duvida = r.duvida ? SIM : '';
  valores.observacoes = String(r.observacoes || '').trim().slice(0, 5000);
  return valores;
}

// Lê a aba base, acrescentando as colunas que faltarem
function lerLinhas_() {
  const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ABA_BASE);
  if (!aba) throw new Error('A planilha não tem a aba "' + ABA_BASE + '". Rode Validador → Preparar planilha.');

  let cabecalho = aba.getRange(1, 1, 1, Math.max(aba.getLastColumn(), 1)).getValues()[0].map(c => String(c).trim());
  if (cabecalho.indexOf('id_texto') < 0) throw new Error('A aba "' + ABA_BASE + '" precisa de uma coluna id_texto.');
  const faltando = COLUNAS_CATEGORIZACAO.concat(CONTROLE).filter(c => cabecalho.indexOf(c) < 0);
  if (faltando.length) {
    aba.getRange(1, cabecalho.length + 1, 1, faltando.length).setValues([faltando]).setFontWeight('bold');
    cabecalho = cabecalho.concat(faltando);
  }
  const col = {};
  cabecalho.forEach((c, i) => { if (c && !col[c]) col[c] = i + 1; });
  // Datas e horários ficam como texto, para a planilha não convertê-los
  if (aba.getMaxRows() > 1) {
    ['categorizado_em', 'reservado_em'].forEach(c => aba.getRange(2, col[c], aba.getMaxRows() - 1).setNumberFormat('@'));
  }

  const n = aba.getLastRow() - 1;
  const valores = n > 0 ? aba.getRange(2, 1, n, cabecalho.length).getValues() : [];
  const fuso = Session.getScriptTimeZone();
  const linhas = valores.map((v, i) => {
    const obj = { _linha: i + 2 };
    cabecalho.forEach((c, j) => {
      if (!c) return;
      const x = v[j];
      obj[c] = x instanceof Date ? Utilities.formatDate(x, fuso, 'dd/MM/yyyy') : String(x ?? '').trim();
    });
    return obj;
  }).filter(l => l.id_texto);

  // Fila na ordem da coluna "ordem" (se existir), depois na ordem da planilha
  linhas.sort((a, b) => (Number(a.ordem) || Infinity) - (Number(b.ordem) || Infinity) || a._linha - b._linha);
  return { aba, col, linhas };
}

// Lê a aba de orientações: cada linha vira [coluna A, coluna B]
function lerOrientacoes_() {
  const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ABA_ORIENTACOES);
  if (!aba || aba.getLastRow() === 0) return [];
  return aba.getRange(1, 1, aba.getLastRow(), Math.min(Math.max(aba.getLastColumn(), 1), 2)).getDisplayValues()
    .map(r => [String(r[0] || '').trim(), String(r[1] || '').trim()])
    .filter(r => r[0] || r[1]);
}

function contar_(linhas, avaliador) {
  const porAvaliador = {};
  const feitas = linhas.filter(l => l.categorizado_em);
  feitas.forEach(l => { porAvaliador[l.avaliador] = (porAvaliador[l.avaliador] || 0) + 1; });
  return {
    total: linhas.length,
    feitas: feitas.length,
    duvidas: feitas.filter(l => l.duvida).length,
    minhas: avaliador ? (porAvaliador[avaliador] || 0) : undefined,
    avaliadores: porAvaliador
  };
}

// O que a página recebe de cada texto
function publico_(l) {
  const r = {};
  Object.keys(l).forEach(k => { if (k !== '_linha' && k !== 'reservado_por' && k !== 'reservado_em') r[k] = l[k]; });
  r.respostas = {
    duvida: l.duvida === SIM,
    observacoes: l.observacoes || ''
  };
  OBJETOS.forEach(o => { r.respostas[o.id] = { presente: l[o.presente] || '', valencia: l[o.valencia] || '' }; });
  return r;
}

function carimbo_(d) {
  return Utilities.formatDate(d, Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm:ssXXX");
}

// Textos que começam com = + - @ seriam lidos como fórmula pela planilha
function texto_(valor) {
  const s = valor === null || valor === undefined ? '' : String(valor);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

// Conteúdo inicial da aba "orientacoes" (substitua pelas orientações do projeto).
// Coluna A: termo ou título (comece com "#" para virar título de seção). Coluna B: explicação.
const MODELO_ORIENTACOES = [
  ['# Como categorizar', ''],
  ['Leitura', 'Leia o texto completo antes de responder. Se o texto não aparecer no validador, use o link ou a referência do acervo.'],
  ['Presença', 'Marque "Sim" quando o objeto é mencionado ou claramente tratado no texto; "Não" quando não aparece.'],
  ['Valência', 'Só é pedida quando o objeto está presente. Considere a avaliação que o texto faz do objeto como um todo.'],
  ['Dúvida', 'Marque quando não tiver certeza e explique o motivo em Observações. O texto fica sinalizado para revisão.'],
  ['# Valências', ''],
  ['Favorável', 'O texto avalia positivamente o objeto.'],
  ['Neutra', 'O texto menciona o objeto sem avaliá-lo.'],
  ['Contrária', 'O texto avalia negativamente o objeto.'],
  ['Ambivalente', 'O texto traz avaliações positivas e negativas sem que uma predomine.'],
  ['# Atenção', ''],
  ['', 'Estas orientações são um modelo. Substitua o conteúdo desta aba pelas orientações oficiais do projeto: o validador mostra o que estiver aqui.']
];
