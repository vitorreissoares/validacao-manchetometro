// Ponte entre a janela do Sorter e o programa (arquivos, chave da API e IA)
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("sorter", {
  abrirArquivo: opcoes => ipcRenderer.invoke("abrir-arquivo", opcoes),
  salvarArquivo: dados => ipcRenderer.invoke("salvar-arquivo", dados),
  lerExemplo: () => ipcRenderer.invoke("ler-exemplo"),
  mostrarArquivo: caminho => ipcRenderer.invoke("mostrar-arquivo", caminho),
  lerChave: () => ipcRenderer.invoke("chave-ler"),
  guardarChave: chave => ipcRenderer.invoke("chave-guardar", chave),
  categorizar: pedido => ipcRenderer.invoke("ia-categorizar", pedido),
});
