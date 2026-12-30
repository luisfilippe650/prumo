import { EN } from "./i18n-en";

export type Idioma = "pt" | "en";

/**
 * O texto-fonte do app é o português: `t("Resumo do mês")` devolve o próprio texto em português
 * ou a tradução, conforme o idioma escolhido. Valores entram por {nome}, passados no segundo argumento.
 * O idioma fica numa variável do módulo para os formatadores (valores, meses) usarem o mesmo.
 */
let idiomaAtual: Idioma = "pt";

export const idiomaDoApp = () => idiomaAtual;

export function definirIdiomaDoApp(idioma: Idioma): void {
  idiomaAtual = idioma;
}

export function t(texto: string, valores?: Record<string, string | number>): string {
  const traduzido = idiomaAtual === "en" ? (EN[texto] ?? texto) : texto;
  return valores ? traduzido.replace(/\{(\w+)\}/g, (_, nome: string) => String(valores[nome] ?? "")) : traduzido;
}
