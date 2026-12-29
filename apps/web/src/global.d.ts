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
