import type { Centavos, Mes } from "@financas/core";

const formatadorDeReais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatarReais(centavos: Centavos): string {
  return formatadorDeReais.format(centavos / 100);
}

const NOMES_DOS_MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** "2026-12" vira "dez/2026". */
export function formatarMes(mes: Mes): string {
  const [ano, numero] = mes.split("-");
  return `${NOMES_DOS_MESES[Number(numero) - 1]}/${ano}`;
}

/** Converte o que a pessoa digitou ("1.234,56" ou "59,9") em centavos. Devolve null se não for um valor válido. */
export function reaisParaCentavos(digitado: string): Centavos | null {
  const semPontos = digitado.trim().replace(/\./g, "");
  if (!/^\d+(,\d{1,2})?$/.test(semPontos)) return null;
  const [reais, centavos = ""] = semPontos.split(",");
  return Number(reais) * 100 + Number(centavos.padEnd(2, "0"));
}
