import type { Mes } from "../dominio/mes";
import type { Centavos, Compra, DadosFinanceiros, SemId } from "../dominio/tipos";
import { projetar, type ResumoMes } from "./projecao";

export type Mudanca =
  | { tipo: "valor_fixo"; lancamentoId: number; valorCentavos: Centavos }
  | { tipo: "valor_parcela"; compraId: number; valorParcelaCentavos: Centavos }
  | { tipo: "nova_compra"; compra: SemId<Compra> };

export interface Simulacao {
  atual: ResumoMes[];
  simulada: ResumoMes[];
  /** Quanto o acumulado do último mês muda por causa da simulação. */
  diferencaNoAcumuladoFinal: Centavos;
}

const ID_DA_COMPRA_SIMULADA = -1;

/** Devolve uma cópia dos dados com a mudança aplicada. Os dados originais não são alterados. */
function aplicarMudanca(dados: DadosFinanceiros, mudanca: Mudanca): DadosFinanceiros {
  switch (mudanca.tipo) {
    case "valor_fixo":
      return {
        ...dados,
        lancamentosFixos: dados.lancamentosFixos.map((l) =>
          l.id === mudanca.lancamentoId ? { ...l, valorCentavos: mudanca.valorCentavos } : l,
        ),
      };
    case "valor_parcela":
      return {
        ...dados,
        compras: dados.compras.map((c) =>
          c.id === mudanca.compraId ? { ...c, valorParcelaCentavos: mudanca.valorParcelaCentavos } : c,
        ),
      };
    case "nova_compra":
      return { ...dados, compras: [...dados.compras, { ...mudanca.compra, id: ID_DA_COMPRA_SIMULADA }] };
  }
}

export function simular(
  dados: DadosFinanceiros,
  mudanca: Mudanca,
  mesInicial: Mes,
  quantidade: number,
  mesAtual: Mes,
): Simulacao {
  const atual = projetar(dados, mesInicial, quantidade, mesAtual);
  const simulada = projetar(aplicarMudanca(dados, mudanca), mesInicial, quantidade, mesAtual);
  const diferencaNoAcumuladoFinal = simulada[simulada.length - 1].acumulado - atual[atual.length - 1].acumulado;
  return { atual, simulada, diferencaNoAcumuladoFinal };
}
