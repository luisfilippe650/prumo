import { contextBridge } from "electron";

/** Lê um valor passado pelo processo principal (`--nome=valor`). */
function argumento(nome: string): string {
  const prefixo = `--${nome}=`;
  return process.argv.find((a) => a.startsWith(prefixo))?.slice(prefixo.length) ?? "";
}

// A tela recebe só o token da sessão e o texto da configuração do Claude; nada de Node.js.
contextBridge.exposeInMainWorld("financasApp", {
  token: argumento("financas-token"),
  configuracaoDoClaude: JSON.parse(decodeURIComponent(argumento("financas-claude")) || "{}"),
});
