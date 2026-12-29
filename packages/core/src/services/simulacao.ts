import type { Mes } from "../dominio/mes";
import type { Centavos, Compra, DadosFinanceiros, Recebivel, SemId } from "../dominio/tipos";
import { dividirParcela } from "./divisao";
import { projetar, type ResumoMes } from "./projecao";

export type Mudanca =
  | { tipo: "valor_fixo"; lancamentoId: number; valorCentavos: Centavos }
  | { tipo: "valor_parcela"; compraId: number; valorParcelaCentavos: Centavos }
  | { tipo: "nova_compra"; compra: SemId<Compra>; divisao?: { pessoa: string } };

export interface Simulacao {
  atual: ResumoMes[];
  simulada: ResumoMes[];
  /** Quanto o acumulado do último mês muda por causa da simulação. */
  diferencaNoAcumuladoFinal: Centavos;
}

const ID_SIMULADO = -1;

function recebivelDaDivisao(compra: SemId<Compra>, pessoa: string): Recebivel {
  return {
    id: ID_SIMULADO,
    pessoa,
    descricao: compra.descricao,
    valorParcelaCentavos: dividirParcela(compra.valorParcelaCentavos).outraPessoa,
    totalParcelas: compra.totalParcelas,
    primeiroMes: compra.primeiroMes,
    compraId: ID_SIMULADO,
  };
}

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
      return {
        ...dados,
        compras: [...dados.compras, { ...mudanca.compra, id: ID_SIMULADO }],
        recebiveis: mudanca.divisao ? [...dados.recebiveis, recebivelDaDivisao(mudanca.compra, mudanca.divisao.pessoa)] : dados.recebiveis,
      };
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
