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

const arquivoChave = () => path.join(app.getPath("userData"), "chave-api.bin");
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

ipcMain.handle("chave-ler", () => {
  try {
    const dados = fs.readFileSync(arquivoChave());
    return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(dados) : dados.toString("utf8");
  } catch { return ""; }
});

ipcMain.handle("chave-guardar", (_e, chave) => {
  try {
    if (!chave) { fs.rmSync(arquivoChave(), { force: true }); return true; }
    const dados = safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(chave) : Buffer.from(chave, "utf8");
    fs.mkdirSync(path.dirname(arquivoChave()), { recursive: true });
    fs.writeFileSync(arquivoChave(), dados, { mode: 0o600 });
    return true;
  } catch { return false; }
});


// ---------------------------------------------------------
// IA: uma chamada à API da Anthropic por texto
// ---------------------------------------------------------

ipcMain.handle("ia-categorizar", async (_e, { chave, modelo, fallbacks, sistema, usuario, esquema }) => {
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
    { label: "Arquivo", submenu: [{ role: process.platform === "darwin" ? "close" : "quit", label: "Sair" }] },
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
