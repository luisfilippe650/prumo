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
    configuracaoDoPainel: () => ipcRenderer.invoke("integracoes:painel-configuracao"),
    atualizarPainel: (mudancas: unknown) => ipcRenderer.invoke("integracoes:painel-atualizar", mudancas),
  },
  /** Pergunta ao GitHub se há versão nova. Só roda quando a pessoa clica. */
  verificarAtualizacao: () => ipcRenderer.invoke("app:verificar-atualizacao"),
  /** Salva a tela atual como PDF, depois de a pessoa escolher onde. */
  salvarPdf: (mes: string) => ipcRenderer.invoke("app:salvar-pdf", mes),
  /** Baixa o .deb da versão nova, confere a soma e abre o instalador do sistema (que pede a senha). */
  atualizar: () => ipcRenderer.invoke("app:atualizar"),
  /** Pede para checar os alertas agora (depois de cadastrar uma compra ou mudar as opções). */
  verificarAlertas: () => ipcRenderer.invoke("alertas:verificar"),
  /** O painel do GNOME abre o app já no cadastro rápido ("prumo --novo"). */
  cadastroPendente: () => ipcRenderer.invoke("app:cadastro-pendente"),
  aoPedirNovoCadastro: (aoPedir: () => void) => {
    ipcRenderer.on("app:novo-cadastro", aoPedir);
    return () => ipcRenderer.removeListener("app:novo-cadastro", aoPedir);
  },
  configuracaoDoClaude: JSON.parse(decodeURIComponent(argumento("financas-claude")) || "{}"),
});
