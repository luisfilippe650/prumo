import { join } from "node:path";
import { iniciarApi, type ApiEmExecucao } from "@financas/api";
import { executarManutencao } from "@financas/core/manutencao";
import { caminhoPadraoDoBanco } from "@financas/core/sqlite";
import { app, BrowserWindow, ipcMain, Menu, nativeTheme, session, shell } from "electron";
import { ativarTimer, desativarTimer, estadoDasIntegracoes, instalarExtensao, removerExtensao, type Caminhos } from "./integracoes";

const empacotado = app.isPackaged;
// Empacotado, a tela e o servidor MCP vão em `resources/`; em desenvolvimento ficam nas pastas dos outros apps.
const pastaDaTela = empacotado ? join(process.resourcesPath, "tela") : join(__dirname, "../../web/dist");
const scriptDoMcp = empacotado ? join(process.resourcesPath, "mcp/main.js") : join(__dirname, "../../mcp/dist/main.js");

const caminhosDasIntegracoes: Caminhos = {
  executavel: process.execPath,
  scriptDeManutencao: empacotado ? join(process.resourcesPath, "manutencao/main.cjs") : join(__dirname, "manutencao.cjs"),
  pastaDaExtensao: empacotado ? join(process.resourcesPath, "gnome-extension") : join(__dirname, "../../gnome-extension/financas@app-financias"),
};

/** O Claude Desktop inicia o MCP com o próprio executável do app, que roda como Node: ninguém precisa instalar Node.js. */
function configuracaoDoClaude() {
  return {
    mcpServers: {
      financas: { command: process.execPath, args: [scriptDoMcp], env: { ELECTRON_RUN_AS_NODE: "1" } },
    },
  };
}

// Só a tela que o próprio app serve pode rodar aqui: nenhum site externo é carregado.
const POLITICA_DE_CONTEUDO = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'";

const LINKS_EXTERNOS_PERMITIDOS = ["https://github.com/luisfilippe650", "https://www.linkedin.com/in/"];

let api: ApiEmExecucao | undefined;
let janela: BrowserWindow | undefined;
let encerrando = false;

function criarJanela(emExecucao: ApiEmExecucao): BrowserWindow {
  const origem = `http://127.0.0.1:${emExecucao.porta}`;
  const nova = new BrowserWindow({
    width: 1100,
    height: 760,
    minWidth: 880,
    minHeight: 600,
    title: "Prumo",
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#000000" : "#f5f5f7",
    show: false,
    webPreferences: {
      preload: join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      additionalArguments: [
        `--financas-token=${emExecucao.token}`,
        `--financas-claude=${encodeURIComponent(JSON.stringify(configuracaoDoClaude()))}`,
      ],
    },
  });

  // Nada abre dentro do app. Só os links da tela "Sobre" vão para o navegador do sistema.
  nova.webContents.setWindowOpenHandler(({ url }) => {
    if (LINKS_EXTERNOS_PERMITIDOS.some((prefixo) => url.startsWith(prefixo))) void shell.openExternal(url);
    return { action: "deny" };
  });
  nova.webContents.on("will-navigate", (evento, url) => {
    if (new URL(url).origin !== origem) evento.preventDefault();
  });
  nova.once("ready-to-show", () => nova.show());
  void nova.loadURL(`${origem}/`);
  return nova;
}

/** Os comandos abaixo mexem no computador: só a nossa janela, vinda da nossa API, pode pedi-los. */
function registrarIntegracoes(origemPermitida: () => string | undefined): void {
  const permitido = (url: string) => origemPermitida() !== undefined && new URL(url).origin === origemPermitida();
  const comando = <T>(canal: string, fazer: () => Promise<T>) =>
    ipcMain.handle(canal, (evento) => {
      if (!evento.senderFrame || !permitido(evento.senderFrame.url)) throw new Error("Origem não permitida");
      return fazer();
    });
  comando("integracoes:estado", estadoDasIntegracoes);
  comando("integracoes:ativar-timer", () => ativarTimer(caminhosDasIntegracoes));
  comando("integracoes:desativar-timer", desativarTimer);
  comando("integracoes:instalar-extensao", () => instalarExtensao(caminhosDasIntegracoes));
  comando("integracoes:remover-extensao", removerExtensao);
}

function protegerSessao(): void {
  session.defaultSession.setPermissionRequestHandler((_conteudo, permissao, responder) => {
    // O único pedido legítimo é copiar a configuração do Claude para a área de transferência.
    responder(permissao === "clipboard-sanitized-write");
  });
  session.defaultSession.webRequest.onHeadersReceived((detalhes, responder) => {
    responder({ responseHeaders: { ...detalhes.responseHeaders, "Content-Security-Policy": [POLITICA_DE_CONTEUDO] } });
  });
}

async function iniciar(): Promise<void> {
  protegerSessao();
  registrarIntegracoes(() => (api ? `http://127.0.0.1:${api.porta}` : undefined));
  Menu.setApplicationMenu(null);
  api = await iniciarApi({ caminhoDoBanco: caminhoPadraoDoBanco(), pastaDaTela });
  janela = criarJanela(api);
}

if (!app.requestSingleInstanceLock()) {
  // Já existe um app aberto usando o mesmo banco: só traz aquele para a frente.
  app.quit();
} else {
  app.on("second-instance", () => {
    if (janela?.isMinimized()) janela.restore();
    janela?.focus();
  });

  // Fechar a janela encerra o app e a API junto. Nada fica rodando em segundo plano.
  app.on("window-all-closed", () => app.quit());
  app.on("before-quit", (evento) => {
    if (encerrando || !api) return;
    evento.preventDefault();
    encerrando = true;
    api
      .parar()
      // Deixa o painel do GNOME e o backup em dia; falhar aqui não pode impedir de fechar.
      .then(() => executarManutencao(caminhoPadraoDoBanco()))
      .catch((erro) => console.error("manutenção ao fechar falhou:", erro))
      .finally(() => app.quit());
  });

  void app.whenReady().then(iniciar);
}
