import type { Categoria, Centavos } from "../dominio/tipos";
import type { GastoDaCategoria } from "./gastos-por-categoria";

/** Limite mensal por categoria, guardado como preferência: o id da categoria (texto) leva ao valor em centavos. */
export type Orcamentos = Record<string, Centavos>;

export const CHAVE_DOS_ORCAMENTOS = "orcamentos";

export type NivelDoOrcamento = "ok" | "perto" | "estourado";

export interface StatusDoOrcamento {
  categoriaId: number;
  nome: string;
  limiteCentavos: Centavos;
  gastoCentavos: Centavos;
  percentual: number;
  /** Quanto ainda cabe no limite; negativo quando passou. */
  restanteCentavos: Centavos;
  nivel: NivelDoOrcamento;
}

const LIMITE_DE_ATENCAO = 80;

export function nivelDoOrcamento(percentual: number): NivelDoOrcamento {
  if (percentual >= 100) return "estourado";
  return percentual >= LIMITE_DE_ATENCAO ? "perto" : "ok";
}

/** Compara o gasto do mês de cada categoria com o limite dela, do mais perto de estourar para o mais folgado. */
export function statusDosOrcamentos(orcamentos: Orcamentos, categorias: Categoria[], gastos: GastoDaCategoria[]): StatusDoOrcamento[] {
  const gastoDe = new Map(gastos.map((g) => [g.categoriaId, g.valorCentavos]));
  return categorias
    .filter((c) => orcamentos[String(c.id)] > 0)
    .map((c) => {
      const limiteCentavos = orcamentos[String(c.id)];
      const gastoCentavos = gastoDe.get(c.id) ?? 0;
      const percentual = Math.round((gastoCentavos / limiteCentavos) * 100);
      return { categoriaId: c.id, nome: c.nome, limiteCentavos, gastoCentavos, percentual, restanteCentavos: limiteCentavos - gastoCentavos, nivel: nivelDoOrcamento(percentual) };
    })
    .sort((a, b) => b.percentual - a.percentual);
}
