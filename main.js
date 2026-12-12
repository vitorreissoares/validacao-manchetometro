// =========================================================
// SORTER — programa de computador
// Abre a janela do aplicativo (pasta app/) e faz, do lado do computador,
// o que a janela não pode fazer sozinha: abrir e salvar arquivos,
// guardar a chave da API com segurança e conversar com a API da IA.
// =========================================================

const { app, BrowserWindow, Menu, shell, dialog, ipcMain, safeStorage } = require("electron");
const path = require("path");
const fs = require("fs");
const Anthropic = require("@anthropic-ai/sdk");

const NOME = "Sorter";
let janela = null;

const PROVEDORES = ["openrouter", "anthropic"];
const arquivoChave = provedor => path.join(app.getPath("userData"), `chave-${provedor}.bin`);
const arquivoChaveAntigo = () => path.join(app.getPath("userData"), "chave-api.bin"); // versões até 1.0.2 (Anthropic)
const OPENROUTER = (process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1").replace(/\/$/, "");
const pastaExemplo = app.isPackaged ? path.join(process.resourcesPath, "exemplo") : path.join(__dirname, "dados");


// ---------------------------------------------------------
// Arquivos
// ---------------------------------------------------------

ipcMain.handle("abrir-arquivo", async (_e, opcoes = {}) => {
  const r = await dialog.showOpenDialog(janela, {
    title: opcoes.titulo || "Abrir arquivo",
    defaultPath: app.getPath("documents"),
    filters: opcoes.filtros || [{ name: "Planilha CSV", extensions: ["csv"] }],
    properties: ["openFile"],
  });
  if (r.canceled || !r.filePaths.length) return null;
  const f = r.filePaths[0];
  return { nome: path.basename(f), conteudo: fs.readFileSync(f, "utf8") };
});

ipcMain.handle("salvar-arquivo", async (_e, { nome, conteudo, filtros }) => {
  const r = await dialog.showSaveDialog(janela, {
    title: "Salvar",
    defaultPath: path.join(app.getPath("documents"), nome),
    filters: filtros || [{ name: "Planilha CSV", extensions: ["csv"] }],
  });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, conteudo, "utf8");
  return r.filePath;
});

ipcMain.handle("ler-exemplo", () => fs.readFileSync(path.join(pastaExemplo, "base.csv"), "utf8"));

ipcMain.handle("mostrar-arquivo", (_e, caminho) => shell.showItemInFolder(caminho));


// ---------------------------------------------------------
// Chave da API: guardada criptografada pelo sistema (quando disponível)
// ---------------------------------------------------------

ipcMain.handle("chave-ler", (_e, provedor) => {
  if (!PROVEDORES.includes(provedor)) return "";
  try {
    if (provedor === "anthropic" && !fs.existsSync(arquivoChave(provedor)) && fs.existsSync(arquivoChaveAntigo())) {
      fs.renameSync(arquivoChaveAntigo(), arquivoChave(provedor));
    }
    const dados = fs.readFileSync(arquivoChave(provedor));
    return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(dados) : dados.toString("utf8");
  } catch { return ""; }
});

ipcMain.handle("chave-guardar", (_e, provedor, chave) => {
  if (!PROVEDORES.includes(provedor)) return false;
  try {
    if (!chave) { fs.rmSync(arquivoChave(provedor), { force: true }); return true; }
    const dados = safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(chave) : Buffer.from(chave, "utf8");
    fs.mkdirSync(path.dirname(arquivoChave(provedor)), { recursive: true });
    fs.writeFileSync(arquivoChave(provedor), dados, { mode: 0o600 });
    return true;
  } catch { return false; }
});


// ---------------------------------------------------------
// IA: uma chamada por texto, pelo OpenRouter ou direto na Anthropic
// ---------------------------------------------------------

ipcMain.handle("ia-categorizar", (_e, pedido) =>
  pedido.provedor === "anthropic" ? categorizarAnthropic(pedido) : categorizarOpenRouter(pedido));

async function categorizarAnthropic({ chave, modelo, fallbacks, sistema, usuario, esquema }) {
  const client = new Anthropic({ apiKey: chave });
  const params = {
    model: modelo,
    max_tokens: 16000,
    system: [{ type: "text", text: sistema, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: usuario }],
    output_config: { effort: "medium", format: { type: "json_schema", schema: esquema } },
  };
  try {
    const resp = fallbacks
      ? await client.beta.messages.create({ ...params, betas: ["server-side-fallback-2026-07-01"], fallbacks })
      : await client.messages.create(params);
    if (resp.stop_reason === "refusal") return { erro: "a IA se recusou a categorizar este texto." };
    if (resp.stop_reason === "max_tokens") return { erro: "a resposta da IA veio incompleta." };
    const texto = resp.content.filter(b => b.type === "text").map(b => b.text).join("");
    return { texto, modelo: resp.model };
  } catch (e) {
    return { erro: mensagemErro(e), parar: e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError };
  }
}

// OpenRouter: formato "chat completions", com qualquer modelo disponível lá
async function openRouter(caminho, chave, corpo) {
  const headers = { "HTTP-Referer": "https://github.com/vitorreissoares/validacao-manchetometro", "X-Title": NOME };
  if (chave) headers.Authorization = `Bearer ${chave}`;
  if (corpo) headers["Content-Type"] = "application/json";
  try {
    const r = await fetch(OPENROUTER + caminho, { method: corpo ? "POST" : "GET", headers,
      body: corpo ? JSON.stringify(corpo) : undefined, signal: AbortSignal.timeout(300000) });
    let json = null;
    try { json = await r.json(); } catch { /* resposta sem JSON */ }
    return { ok: r.ok && !json?.error, status: json?.error?.code || r.status, json };
  } catch (e) {
    return { ok: false, status: 0, json: { error: { message: e.name === "TimeoutError" ? "a IA demorou demais para responder." : "sem conexão com o OpenRouter (verifique a internet)." } } };
  }
}

function erroOpenRouter(r) {
  const msg = r.json?.error?.message || `erro ${r.status}`;
  const porCodigo = {
    401: "chave do OpenRouter inválida.",
    402: "créditos insuficientes na conta do OpenRouter.",
    403: "o provedor do modelo bloqueou este texto (moderação): " + msg,
    404: "modelo não encontrado no OpenRouter: " + msg,
    408: "a IA demorou demais para responder.",
    429: "limite de uso atingido; espere um pouco e tente de novo.",
    502: "o modelo está indisponível no momento: " + msg,
    503: "nenhum provedor disponível para este modelo agora: " + msg,
  };
  return { erro: porCodigo[r.status] || "erro do OpenRouter: " + msg, parar: r.status === 401 || r.status === 402 };
}

// Tira o JSON da resposta, mesmo que venha entre ```json ... ``` ou com texto em volta
function extrairJSON(texto) {
  const s = String(texto || "").replace(/```(?:json)?/gi, "");
  const i = s.indexOf("{"), f = s.lastIndexOf("}");
  return i >= 0 && f > i ? s.slice(i, f + 1) : s.trim();
}

const semEstruturado = new Set(); // modelos que recusaram response_format nesta sessão

async function categorizarOpenRouter({ chave, modelo, sistema, usuario, esquema }) {
  // A instrução vai sempre no prompt; o formato estruturado é pedido quando o modelo aceita
  const instrucao = "\n\nResponda somente com um objeto JSON válido, sem texto antes ou depois, seguindo exatamente este JSON Schema:\n" + JSON.stringify(esquema);
  const base = { model: modelo, messages: [{ role: "system", content: sistema + instrucao }, { role: "user", content: usuario }] };
  let r;
  if (!semEstruturado.has(modelo)) {
    r = await openRouter("/chat/completions", chave, { ...base,
      response_format: { type: "json_schema", json_schema: { name: "categorizacao", strict: true, schema: esquema } } });
  }
  if (!r || (!r.ok && r.status === 400)) {   // modelo sem saída estruturada: lembra e pede só pela instrução
    if (r) semEstruturado.add(modelo);
    r = await openRouter("/chat/completions", chave, base);
  }
  if (!r.ok) return erroOpenRouter(r);
  const escolha = r.json?.choices?.[0];
  if (!escolha) return { erro: "o OpenRouter não devolveu resposta." };
  if (escolha.finish_reason === "length") return { erro: "a resposta da IA veio incompleta." };
  let conteudo = escolha.message?.content;
  if (Array.isArray(conteudo)) conteudo = conteudo.map(p => p.text || "").join("");
  if (!conteudo) return { erro: escolha.finish_reason === "content_filter" ? "o provedor do modelo bloqueou este texto (moderação)." : "a resposta da IA veio vazia." };
  return { texto: extrairJSON(conteudo), modelo: r.json.model || modelo };
}

ipcMain.handle("openrouter-modelos", async () => {
  const r = await openRouter("/models");
  if (!r.ok || !Array.isArray(r.json?.data)) return { erro: erroOpenRouter(r).erro };
  const porMilhao = v => (v === undefined || v === null || v === "" || isNaN(Number(v))) ? null : Number(v) * 1e6;
  return { modelos: r.json.data.map(m => ({
    id: m.id, nome: m.name || m.id, contexto: m.context_length || null,
    entrada: porMilhao(m.pricing?.prompt), saida: porMilhao(m.pricing?.completion),
    estruturado: Array.isArray(m.supported_parameters) ? m.supported_parameters.includes("structured_outputs") : null,
  })).sort((a, b) => a.id.localeCompare(b.id)) };
});

ipcMain.handle("testar-chave", async (_e, { provedor, chave }) => {
  if (!chave) return { erro: "informe a chave." };
  if (provedor === "anthropic") {
    try { await new Anthropic({ apiKey: chave }).models.list(); return { ok: "Chave válida." }; }
    catch (e) { return { erro: mensagemErro(e) }; }
  }
  let r = await openRouter("/key", chave);
  if (r.status === 404) r = await openRouter("/auth/key", chave); // endereço antigo
  if (!r.ok) return { erro: erroOpenRouter(r).erro };
  const d = r.json?.data || {};
  const dolar = v => "US$ " + Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
  const partes = ["Chave válida" + (d.label ? ` (${d.label})` : "") + "."];
  if (d.usage !== undefined && d.usage !== null) partes.push(`Uso até agora: ${dolar(d.usage)}.`);
  if (d.limit !== undefined && d.limit !== null) partes.push(`Limite da chave: ${dolar(d.limit)}.`);
  if (d.limit_remaining !== undefined && d.limit_remaining !== null) partes.push(`Restante: ${dolar(d.limit_remaining)}.`);
  return { ok: partes.join(" ") };
});

function mensagemErro(e) {
  if (e instanceof Anthropic.AuthenticationError) return "chave da API inválida.";
  if (e instanceof Anthropic.PermissionDeniedError) return "a chave não tem permissão para este modelo.";
  if (e instanceof Anthropic.NotFoundError) return "modelo não encontrado para esta chave.";
  if (e instanceof Anthropic.RateLimitError) return "limite de uso da API atingido; espere um pouco e tente de novo.";
  if (e instanceof Anthropic.BadRequestError) return "pedido recusado pela API: " + (e.error?.error?.message || e.message);
  if (e instanceof Anthropic.APIConnectionError) return "sem conexão com a API (verifique a internet).";
  if (e instanceof Anthropic.APIError) return `erro da API (${e.status ?? "?"}): ${e.message}`;
  return e?.message || String(e);
}


// ---------------------------------------------------------
// Janela e menu
// ---------------------------------------------------------

function montarMenu() {
  const modelo = [
    ...(process.platform === "darwin" ? [{ role: "appMenu" }] : []),
    { label: "Arquivo", submenu: [
      { label: "Abrir base de exemplo (Manchetômetro)", click: () => janela?.webContents.send("abrir-exemplo") },
      { type: "separator" },
      { role: process.platform === "darwin" ? "close" : "quit", label: "Sair" } ] },
    { label: "Editar", submenu: [
      { role: "undo", label: "Desfazer" }, { role: "redo", label: "Refazer" }, { type: "separator" },
      { role: "cut", label: "Recortar" }, { role: "copy", label: "Copiar" }, { role: "paste", label: "Colar" },
      { role: "selectAll", label: "Selecionar tudo" } ] },
    { label: "Exibir", submenu: [
      { role: "zoomIn", label: "Aumentar" }, { role: "zoomOut", label: "Diminuir" }, { role: "resetZoom", label: "Tamanho normal" },
      { type: "separator" }, { role: "togglefullscreen", label: "Tela cheia" },
      { type: "separator" }, { role: "toggleDevTools", label: "Ferramentas de desenvolvimento" } ] },
    { label: "Ajuda", submenu: [
      { label: "Página do projeto", click: () => shell.openExternal("https://github.com/vitorreissoares/validacao-manchetometro") },
      { label: `Sobre o ${NOME}`, click: () => dialog.showMessageBox(janela, {
          type: "info", title: NOME, message: `${NOME} ${app.getVersion()}`,
          detail: "Categorização de textos com validação humana e sugestões por IA." }) } ] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(modelo));
}

function criarJanela() {
  janela = new BrowserWindow({
    width: 1440, height: 920, minWidth: 980, minHeight: 640,
    title: NOME, backgroundColor: "#f5f7fb", autoHideMenuBar: true, show: false,
    icon: path.join(__dirname, "build", "icon.png"),
    webPreferences: { contextIsolation: true, nodeIntegration: false, spellcheck: true,
                      preload: path.join(__dirname, "preload.js") },
  });
  janela.once("ready-to-show", () => janela.show());
  // Links externos abrem no navegador
  janela.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: "deny" }; });
  janela.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("file:")) { e.preventDefault(); shell.openExternal(url); } });
  janela.loadFile(path.join(__dirname, "app", "index.html"));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => { if (janela) { if (janela.isMinimized()) janela.restore(); janela.focus(); } });
  app.whenReady().then(() => { montarMenu(); criarJanela(); });
  app.on("window-all-closed", () => app.quit());
}
