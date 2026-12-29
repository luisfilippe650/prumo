/** O que o Electron (preload) entrega à tela. Fora do app desktop, `window.financasApp` não existe. */
interface Window {
  financasApp?: {
    token: string;
    integracoes: {
      estado(): Promise<{ systemdDisponivel: boolean; timerAtivo: boolean; gnomeDisponivel: boolean; extensaoInstalada: boolean; extensaoAtiva: boolean }>;
      ativarTimer(): Promise<string>;
      desativarTimer(): Promise<string>;
      instalarExtensao(): Promise<string>;
      removerExtensao(): Promise<string>;
    };
    /** Trecho para colar no claude_desktop_config.json. */
    configuracaoDoClaude: { mcpServers: Record<string, unknown> };
  };
}

/** Versão do app, definida pelo Vite a partir de apps/desktop/package.json. */
declare const __VERSAO_DO_APP__: string;

declare module "*.svg" {
  const url: string;
  export default url;
}
