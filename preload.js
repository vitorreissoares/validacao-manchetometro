// Ponte entre a janela do Sort e o programa (arquivos, chave da API e IA)
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("sorter", {
  abrirArquivo: opcoes => ipcRenderer.invoke("abrir-arquivo", opcoes),
  salvarArquivo: dados => ipcRenderer.invoke("salvar-arquivo", dados),
  lerExemplo: () => ipcRenderer.invoke("ler-exemplo"),
  mostrarArquivo: caminho => ipcRenderer.invoke("mostrar-arquivo", caminho),
  lerChave: provedor => ipcRenderer.invoke("chave-ler", provedor),
  guardarChave: (provedor, chave) => ipcRenderer.invoke("chave-guardar", provedor, chave),
  categorizar: pedido => ipcRenderer.invoke("ia-categorizar", pedido),
  modelosOpenRouter: () => ipcRenderer.invoke("openrouter-modelos"),
  testarChave: pedido => ipcRenderer.invoke("testar-chave", pedido),
  nuvemCodigo: () => ipcRenderer.invoke("nuvem-codigo"),
  nuvemLer: link => ipcRenderer.invoke("nuvem-ler", link),
  nuvemGravar: pedido => ipcRenderer.invoke("nuvem-gravar", pedido),
  trabalhos: () => ipcRenderer.invoke("trabalhos-listar"),
  lerTrabalho: id => ipcRenderer.invoke("trabalho-ler", id),
  salvarTrabalho: (id, dados, meta) => ipcRenderer.invoke("trabalho-salvar", id, dados, meta),
  salvarTrabalhoJa: (id, dados, meta) => ipcRenderer.sendSync("trabalho-salvar-sync", id, dados, meta),
  excluirTrabalho: id => ipcRenderer.invoke("trabalho-excluir", id),
  alerta: mensagem => ipcRenderer.sendSync("dialogo", { tipo: "alerta", mensagem }),
  confirmar: mensagem => ipcRenderer.sendSync("dialogo", { tipo: "confirmar", mensagem }),
  aoAbrirExemplo: fn => ipcRenderer.on("abrir-exemplo", () => fn()),
});
