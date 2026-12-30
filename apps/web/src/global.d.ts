interface ConfiguracaoDoPainel {
  idioma: "pt" | "en";
  exibicao: "texto" | "barra" | "ambos";
  valor: "sobra" | "acumulado" | "faturas" | "gasto_do_salario" | "livre_por_dia";
  percentual: "gasto" | "restante";
  mostrarIcone: boolean;
  monocromatico: boolean;
  adicaoRapida: boolean;
  corNoTexto: boolean;
}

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
      configuracaoDoPainel(): Promise<ConfiguracaoDoPainel>;
      atualizarPainel(mudancas: Partial<ConfiguracaoDoPainel>): Promise<ConfiguracaoDoPainel>;
    };
    verificarAlertas(): Promise<void>;
    verificarAtualizacao(): Promise<{ versaoAtual: string; ultimaVersao: string | null; disponivel: boolean; url: string | null; pacote: { nome: string } | null }>;
    atualizar(): Promise<{ versao: string | null }>;
    salvarPdf(mes: string): Promise<{ salvo: boolean }>;
    /** O painel do GNOME pediu o cadastro rápido ("prumo --novo"). */
    cadastroPendente(): Promise<boolean>;
    aoPedirNovoCadastro(aoPedir: () => void): () => void;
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
