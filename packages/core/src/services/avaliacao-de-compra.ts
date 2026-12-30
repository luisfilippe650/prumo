import type { Mes } from "../dominio/mes";
import type { Centavos } from "../dominio/tipos";
import type { Simulacao } from "./simulacao";

export type Veredito = "sim" | "apertado" | "nao";

export interface AvaliacaoDeCompra {
  veredito: Veredito;
  /** Mês em que a sobra fica menor por causa da compra (null se a compra não mexe em nenhum mês). */
  piorMes: Mes | null;
  sobraNoPiorMes: Centavos;
  /** Meses que ficavam no azul e passam a ficar no vermelho por causa da compra. */
  mesesQueFicamNoVermelho: Mes[];
}

/** Abaixo desta fatia da renda, a sobra do mês é considerada apertada. */
const FOLGA_MINIMA_DA_RENDA = 0.1;

/** Valor de cada parcela quando o total é dividido: arredonda para cima, para nunca pagar menos que o preço. */
export function parcelaDoTotal(totalCentavos: Centavos, parcelas: number): Centavos {
  return Math.ceil(totalCentavos / parcelas);
}

/**
 * Responde "posso comprar?" olhando só os meses em que a compra pesa:
 * "nao" se algum mês passa a fechar no vermelho, "apertado" se a sobra cai abaixo de 10% da renda, "sim" nos outros casos.
 */
export function avaliarCompra({ atual, simulada }: Simulacao): AvaliacaoDeCompra {
  const afetados = simulada.flatMap((depois, i) => (depois.sobra < atual[i].sobra ? [{ depois, antes: atual[i] }] : []));
  if (afetados.length === 0) return { veredito: "sim", piorMes: null, sobraNoPiorMes: 0, mesesQueFicamNoVermelho: [] };

  const pior = afetados.reduce((a, b) => (b.depois.sobra < a.depois.sobra ? b : a));
  const mesesQueFicamNoVermelho = afetados.filter(({ depois, antes }) => depois.sobra < 0 && antes.sobra >= 0).map(({ depois }) => depois.mes);
  const apertado = afetados.some(({ depois }) => depois.sobra < depois.rendas * FOLGA_MINIMA_DA_RENDA);
  return {
    veredito: mesesQueFicamNoVermelho.length > 0 ? "nao" : apertado ? "apertado" : "sim",
    piorMes: pior.depois.mes,
    sobraNoPiorMes: pior.depois.sobra,
    mesesQueFicamNoVermelho,
  };
}
