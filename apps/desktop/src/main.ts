import { writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { iniciarApi, type ApiEmExecucao } from "@financas/api";
import { executarManutencao } from "@financas/core/manutencao";
import { caminhoPadraoDoBanco } from "@financas/core/sqlite";
import { app, BrowserWindow, dialog, ipcMain, Menu, nativeTheme, session, shell } from "electron";
import { baixarPacote, verificarAtualizacao } from "./atualizacao";
import { iniciarMonitorDeAlertas } from "./monitor-de-alertas";
import { atualizarConfiguracaoDoPainel, lerConfiguracaoDoPainel } from "./painel-config";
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
let janelinha: BrowserWindow | undefined;
let alertas: ReturnType<typeof iniciarMonitorDeAlertas> | undefined;
let encerrando = false;
// "prumo --novo" (atalho do painel do GNOME) abre o app já com o cadastro rápido.
let cadastroPendente = process.argv.includes("--novo");

/** A janela principal, ou a janelinha só com o formulário do "Adicionar gasto" (prumo --novo-rapido). */
/** Abas que um atalho de fora pode abrir direto (o endereço é fixo; nada vindo de fora entra na URL). */
const ABA_DOS_ATALHOS: Record<string, string> = { "--posso-comprar": "#/posso" };

function criarJanela(emExecucao: ApiEmExecucao, pequena = false, aba = ""): BrowserWindow {
  const origem = `http://127.0.0.1:${emExecucao.porta}`;
  const tamanho = pequena ? { width: 560, height: 400, minWidth: 480, minHeight: 360 } : { width: 1100, height: 760, minWidth: 880, minHeight: 600 };
  const nova = new BrowserWindow({
    ...tamanho,
    autoHideMenuBar: true,
    useContentSize: true,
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
  void nova.loadURL(pequena ? `${origem}/#/novo` : `${origem}/${aba}`);
  return nova;
}

/** Os comandos abaixo mexem no computador: só a nossa janela, vinda da nossa API, pode pedi-los. */
function registrarIntegracoes(origemPermitida: () => string | undefined): void {
  const permitido = (url: string) => origemPermitida() !== undefined && new URL(url).origin === origemPermitida();
  const comando = <T>(canal: string, fazer: (...argumentos: unknown[]) => T | Promise<T>) =>
    ipcMain.handle(canal, (evento, ...argumentos) => {
      if (!evento.senderFrame || !permitido(evento.senderFrame.url)) throw new Error("Origem não permitida");
      return fazer(...argumentos);
    });
  comando("integracoes:estado", estadoDasIntegracoes);
  comando("integracoes:ativar-timer", () => ativarTimer(caminhosDasIntegracoes));
  comando("integracoes:desativar-timer", desativarTimer);
  comando("integracoes:instalar-extensao", () => instalarExtensao(caminhosDasIntegracoes));
  comando("integracoes:remover-extensao", removerExtensao);
  comando("integracoes:painel-configuracao", lerConfiguracaoDoPainel);
  comando("integracoes:painel-atualizar", (mudancas) => atualizarConfiguracaoDoPainel(mudancas));
  // Quem usa o AppImage troca o arquivo à mão: o "Baixar e instalar" é só para a versão instalada pelo .deb.
  const instaladoPorDeb = !process.env.APPIMAGE;
  comando("app:verificar-atualizacao", async () => {
    const resultado = await verificarAtualizacao(app.getVersion());
    return instaladoPorDeb ? resultado : { ...resultado, pacote: null, somas: null };
  });
  // A tela não manda endereço nenhum: o app consulta o release de novo, baixa, confere a soma e entrega ao instalador do sistema.
  comando("app:atualizar", async () => {
    const resultado = await verificarAtualizacao(app.getVersion());
    if (!instaladoPorDeb || !resultado.disponivel || !resultado.pacote || !resultado.somas) throw new Error("Não há atualização para instalar de dentro do app");
    const caminho = await baixarPacote(resultado.pacote, resultado.somas, join(homedir(), ".cache/prumo/atualizacoes"));
    const erro = await shell.openPath(caminho);
    if (erro) throw new Error(`Não foi possível abrir o instalador: ${erro}`);
    return { versao: resultado.ultimaVersao };
  });
  // Salva a tela atual como PDF no lugar que a pessoa escolher. O nome sugerido só aceita um mês, nada vindo da tela vira caminho.
  comando("app:salvar-pdf", async (mes) => {
    if (typeof mes !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(mes) || !janela) throw new Error("Pedido inválido");
    const escolha = await dialog.showSaveDialog(janela, { defaultPath: join(app.getPath("documents"), `prumo-${mes}.pdf`), filters: [{ name: "PDF", extensions: ["pdf"] }] });
    if (escolha.canceled || !escolha.filePath) return { salvo: false };
    await writeFile(escolha.filePath, await janela.webContents.printToPDF({ printBackground: true, pageSize: "A4" }));
    return { salvo: true };
  });
  comando("alertas:verificar", () => alertas?.verificar());
  comando("app:cadastro-pendente", () => {
    const pendente = cadastroPendente;
    cadastroPendente = false;
    return pendente;
  });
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

function abrirJanelaPrincipal(aba = ""): void {
  if (!api) return;
  if (janela) {
    if (janela.isMinimized()) janela.restore();
    janela.focus();
    // Só muda o trecho depois do "#": a página percebe e troca de aba sem recarregar.
    if (aba) void janela.loadURL(`http://127.0.0.1:${api.porta}/${aba}`);
    return;
  }
  janela = criarJanela(api, false, aba);
  janela.on("closed", () => (janela = undefined));
}

/** A aba pedida por um atalho ("prumo --posso-comprar"), ou "" se não houve pedido. */
function abaDosArgumentos(argumentos: string[]): string {
  const pedido = argumentos.find((a) => a in ABA_DOS_ATALHOS);
  return pedido ? ABA_DOS_ATALHOS[pedido] : "";
}

function abrirJanelinha(): void {
  if (!api) return;
  if (janelinha) {
    janelinha.focus();
    return;
  }
  janelinha = criarJanela(api, true);
  janelinha.on("closed", () => (janelinha = undefined));
}

async function iniciar(): Promise<void> {
  protegerSessao();
  registrarIntegracoes(() => (api ? `http://127.0.0.1:${api.porta}` : undefined));
  Menu.setApplicationMenu(null);
  api = await iniciarApi({ caminhoDoBanco: caminhoPadraoDoBanco(), pastaDaTela });
  if (process.argv.includes("--novo-rapido")) abrirJanelinha();
  else abrirJanelaPrincipal(abaDosArgumentos(process.argv));
  // O monitor fala com a nossa própria API, com o token da sessão.
  const { porta, token } = api;
  alertas = iniciarMonitorDeAlertas(async (caminho) => {
    const resposta = await fetch(`http://127.0.0.1:${porta}${caminho}`, { headers: { authorization: `Bearer ${token}` } });
    return resposta.json();
  });
}

if (!app.requestSingleInstanceLock()) {
  // Já existe um app aberto usando o mesmo banco: só traz aquele para a frente.
  app.quit();
} else {
  app.on("second-instance", (_evento, argumentos) => {
    if (argumentos.includes("--novo-rapido")) return abrirJanelinha();
    const jaEstavaAberta = janela !== undefined;
    abrirJanelaPrincipal(abaDosArgumentos(argumentos));
    if (argumentos.includes("--novo")) {
      // Janela recém-criada ainda não carregou: ela mesma pergunta se há cadastro pendente.
      if (jaEstavaAberta) janela?.webContents.send("app:novo-cadastro");
      else cadastroPendente = true;
    }
  });

  // Fechar a janela encerra o app e a API junto. Nada fica rodando em segundo plano.
  app.on("window-all-closed", () => app.quit());
  app.on("before-quit", (evento) => {
    if (encerrando || !api) return;
    evento.preventDefault();
    encerrando = true;
    alertas?.parar();
    api
      .parar()
      // Deixa o painel do GNOME e o backup em dia; falhar aqui não pode impedir de fechar.
      .then(() => executarManutencao(caminhoPadraoDoBanco()))
      .catch((erro) => console.error("manutenção ao fechar falhou:", erro))
      .finally(() => app.quit());
  });

  void app.whenReady().then(iniciar);
}
