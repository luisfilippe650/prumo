import { contextBridge, ipcRenderer } from "electron";

/** Lê um valor passado pelo processo principal (`--nome=valor`). */
function argumento(nome: string): string {
  const prefixo = `--${nome}=`;
  return process.argv.find((a) => a.startsWith(prefixo))?.slice(prefixo.length) ?? "";
}

// A tela recebe só o token da sessão e o texto da configuração do Claude; nada de Node.js.
contextBridge.exposeInMainWorld("financasApp", {
  token: argumento("financas-token"),
  integracoes: {
    estado: () => ipcRenderer.invoke("integracoes:estado"),
    ativarTimer: () => ipcRenderer.invoke("integracoes:ativar-timer"),
    desativarTimer: () => ipcRenderer.invoke("integracoes:desativar-timer"),
    instalarExtensao: () => ipcRenderer.invoke("integracoes:instalar-extensao"),
    removerExtensao: () => ipcRenderer.invoke("integracoes:remover-extensao"),
  },
  configuracaoDoClaude: JSON.parse(decodeURIComponent(argumento("financas-claude")) || "{}"),
});
