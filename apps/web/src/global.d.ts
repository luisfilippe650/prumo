/** O que o Electron (preload) entrega à tela. Fora do app desktop, `window.financasApp` não existe. */
interface Window {
  financasApp?: {
    token: string;
    /** Trecho para colar no claude_desktop_config.json. */
    configuracaoDoClaude: { mcpServers: Record<string, unknown> };
  };
}
