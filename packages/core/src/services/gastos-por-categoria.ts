import type { Mes } from "../dominio/mes";
import type { Categoria, Centavos, DadosFinanceiros } from "../dominio/tipos";
import { itensComParcelaNoMes } from "./parcelas";
import { lancamentoEstaAtivo } from "./projecao";

export interface GastoDaCategoria {
  /** null reúne tudo o que está sem categoria. */
  categoriaId: number | null;
  nome: string;
  valorCentavos: Centavos;
}

const NOME_SEM_CATEGORIA = "Sem categoria";

/**
 * Quanto cada categoria pesa no mês: parcelas das compras (o valor inteiro da fatura)
 * mais os gastos fixos. O resultado vem do maior para o menor.
 */
export function gastosPorCategoria(dados: DadosFinanceiros, categorias: Categoria[], mes: Mes): GastoDaCategoria[] {
  const totais = new Map<number | null, Centavos>();
  const somarEm = (categoriaId: number | null, valor: Centavos) =>
    totais.set(categoriaId, (totais.get(categoriaId) ?? 0) + valor);

  for (const compra of itensComParcelaNoMes(dados.compras, mes)) {
    somarEm(compra.categoriaId, compra.valorParcelaCentavos);
  }
  for (const gasto of dados.lancamentosFixos) {
    if (gasto.tipo === "gasto" && lancamentoEstaAtivo(gasto, mes)) somarEm(gasto.categoriaId, gasto.valorCentavos);
  }

  const nomes = new Map(categorias.map((c) => [c.id, c.nome]));
  return [...totais]
    .map(([categoriaId, valorCentavos]) => ({
      categoriaId,
      nome: categoriaId === null ? NOME_SEM_CATEGORIA : (nomes.get(categoriaId) ?? NOME_SEM_CATEGORIA),
      valorCentavos,
    }))
    .sort((a, b) => b.valorCentavos - a.valorCentavos);
}
