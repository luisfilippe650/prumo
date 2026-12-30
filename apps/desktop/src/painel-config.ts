import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

/** Aparência do indicador no painel do GNOME. A extensão lê este arquivo ao vivo. */
export interface ConfiguracaoDoPainel {
  idioma: "pt" | "en";
  exibicao: "texto" | "barra" | "ambos";
  valor: "sobra" | "acumulado" | "faturas" | "gasto_do_salario" | "livre_por_dia";
  percentual: "gasto" | "restante";
  mostrarIcone: boolean;
  monocromatico: boolean;
  adicaoRapida: boolean;
  /** Pinta o texto do painel de verde, laranja ou vermelho conforme quanto da renda já foi gasto. */
  corNoTexto: boolean;
}

export const CONFIGURACAO_DO_PAINEL_PADRAO: ConfiguracaoDoPainel = {
  idioma: "pt",
  exibicao: "texto",
  valor: "sobra",
  percentual: "gasto",
  mostrarIcone: true,
  monocromatico: false,
  adicaoRapida: true,
  corNoTexto: false,
};

const OPCOES = {
  idioma: ["pt", "en"],
  exibicao: ["texto", "barra", "ambos"],
  valor: ["sobra", "acumulado", "faturas", "gasto_do_salario", "livre_por_dia"],
  percentual: ["gasto", "restante"],
} as const;

/** Junta o padrão com o que veio, descartando qualquer campo ou valor desconhecido. */
export function validarConfiguracao(bruto: unknown, base: ConfiguracaoDoPainel = CONFIGURACAO_DO_PAINEL_PADRAO): ConfiguracaoDoPainel {
  const lido = (bruto && typeof bruto === "object" ? bruto : {}) as Record<string, unknown>;
  const resultado: ConfiguracaoDoPainel = { ...base };
  for (const campo of Object.keys(OPCOES) as Array<keyof typeof OPCOES>) {
    const valor = lido[campo];
    if ((OPCOES[campo] as readonly unknown[]).includes(valor)) (resultado[campo] as unknown) = valor;
  }
  for (const campo of ["mostrarIcone", "monocromatico", "adicaoRapida", "corNoTexto"] as const) {
    if (typeof lido[campo] === "boolean") resultado[campo] = lido[campo];
  }
  return resultado;
}

const arquivoDaConfiguracao = () => join(homedir(), ".local/share/financas/painel-config.json");

export function lerConfiguracaoDoPainel(): ConfiguracaoDoPainel {
  try {
    return validarConfiguracao(JSON.parse(readFileSync(arquivoDaConfiguracao(), "utf8")));
  } catch {
    return CONFIGURACAO_DO_PAINEL_PADRAO; // ainda não existe ou está ilegível
  }
}

/** Muda só os campos enviados e grava por inteiro de uma vez (a extensão nunca lê um arquivo pela metade). */
export function atualizarConfiguracaoDoPainel(mudancas: unknown): ConfiguracaoDoPainel {
  const nova = validarConfiguracao(mudancas, lerConfiguracaoDoPainel());
  const arquivo = arquivoDaConfiguracao();
  mkdirSync(dirname(arquivo), { recursive: true });
  const temporario = `${arquivo}.tmp`;
  writeFileSync(temporario, JSON.stringify(nova, null, 2));
  renameSync(temporario, arquivo);
  return nova;
}
