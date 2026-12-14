// Teste rápido do programa montado: abre, carrega a base de exemplo e mostra o primeiro texto.
// Uso: xvfb-run -a node build/testar.js caminho/do/executavel
const { _electron } = require("playwright");
const os = require("os"), path = require("path"), fs = require("fs");

(async () => {
  const dados = fs.mkdtempSync(path.join(os.tmpdir(), "sorter-"));
  const app = await _electron.launch({ executablePath: process.argv[2], args: ["--no-sandbox", `--user-data-dir=${dados}`] });
  const w = await app.firstWindow();
  const erros = [];
  w.on("pageerror", e => erros.push(e.message));
  await w.fill("#nome", "Teste");
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.send("abrir-exemplo"));
  await w.waitForSelector("#comecar", { timeout: 20000 });   // base aberta: página Início com os critérios
  await w.click("#comecar");
  await w.waitForSelector(".titulo", { timeout: 20000 });
  for (const aba of ["inicio", "categorizar", "lista", "api"]) {
    await w.click(`[data-aba=${aba}]`);
    await w.waitForTimeout(300);
  }
  await w.click("[data-aba=categorizar]");
  const titulo = await w.textContent(".titulo");
  await app.close();
  if (erros.length) throw new Error("Erros na janela: " + erros.join("; "));
  if (!titulo.trim()) throw new Error("O primeiro texto não apareceu.");
  console.log("Programa ok. Primeiro texto:", titulo.trim());
})().catch(e => { console.error(e.message); process.exit(1); });
