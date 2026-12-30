import { diferencaEmMeses, somarMeses, type Mes } from "../dominio/mes";
import type { Parcelado } from "../dominio/tipos";

/** A parcela `n` cai em `primeiroMes + (n - 1)`. Devolve null se o mês está fora do parcelamento. */
export function numeroDaParcela(item: Parcelado, mes: Mes): number | null {
  const numero = diferencaEmMeses(item.primeiroMes, mes) + 1;
  const dentroDoParcelamento = numero >= 1 && numero <= item.totalParcelas;
  return dentroDoParcelamento ? numero : null;
}

export function mesDaUltimaParcela(item: Parcelado): Mes {
  return somarMeses(item.primeiroMes, item.totalParcelas - 1);
}

export function parcelasRestantes(item: Parcelado, aPartirDe: Mes): number {
  const jaPassaram = Math.max(0, diferencaEmMeses(item.primeiroMes, aPartirDe));
  return Math.max(0, item.totalParcelas - jaPassaram);
}

export function itensComParcelaNoMes<T extends Parcelado>(itens: T[], mes: Mes): T[] {
  return itens.filter((item) => numeroDaParcela(item, mes) !== null);
}
