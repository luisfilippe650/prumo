import type { Centavos, Mes } from "@financas/core";
import { idiomaDoApp } from "./i18n-nucleo";

const formatadores = {
  pt: new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }),
  en: new Intl.NumberFormat("en-US", { style: "currency", currency: "BRL" }),
};

export function formatarReais(centavos: Centavos): string {
  return formatadores[idiomaDoApp()].format(centavos / 100);
}

const NOMES_DOS_MESES = {
  pt: ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

/** "2026-12" vira "dez/2026" (ou "Dec/2026" em inglês). */
export function formatarMes(mes: Mes): string {
  const [ano, numero] = mes.split("-");
  return `${NOMES_DOS_MESES[idiomaDoApp()][Number(numero) - 1]}/${ano}`;
}

/**
 * Converte o que a pessoa digitou em centavos: "1.234,56" ou "59,9" em português, "1,234.56" ou "59.9" em inglês.
 * Devolve null se não for um valor válido.
 */
export function reaisParaCentavos(digitado: string): Centavos | null {
  const ingles = idiomaDoApp() === "en";
  const texto = digitado.trim();
  // Em inglês a vírgula só vale como separador de milhar, em grupos de três: "1,234.56", mas não "59,90".
  const formato = ingles ? /^(\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/ : /^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/;
  if (!formato.test(texto)) return null;
  const [milhar, decimal] = ingles ? [/,/g, "."] : [/\./g, ","];
  const [reais, centavos = ""] = texto.replace(milhar, "").split(decimal);
  return Number(reais) * 100 + Number(centavos.padEnd(2, "0"));
}
