import type { Mes } from "../dominio/mes";
import type { Centavos } from "../dominio/tipos";
import type { FaturaDaConta } from "./faturas-por-conta";

/** Resumo enxuto do mês atual, para fora do app (por exemplo, o painel do GNOME). */
export interface PainelDoMes {
  /** Quando foi gerado, em ISO 8601. */
  atualizadoEm: string;
  mes: Mes;
  sobraCentavos: Centavos;
  acumuladoCentavos: Centavos;
  recebiveisAtrasadosCentavos: Centavos;
  /** Renda do mês e quanto dela já está comprometido (faturas + gastos fixos), para a barra "gasto do salário". */
  rendasCentavos: Centavos;
  faturasCentavos: Centavos;
  gastosCentavos: Centavos;
  /** Dias que faltam no mês, contando hoje. */
  diasRestantes: number;
  /** O que sobra do mês dividido pelos dias que faltam (0 se não sobra nada): quanto dá para gastar por dia. */
  livrePorDiaCentavos: Centavos;
  /** A categoria com orçamento que está mais perto de estourar o limite (null se não há orçamentos). */
  orcamentoMaisApertado: { nome: string; gastoCentavos: Centavos; limiteCentavos: Centavos; percentual: number } | null;
  cartoes: Array<Pick<FaturaDaConta, "nome" | "diaVencimento" | "faturaCentavos" | "pendenteCentavos">>;
}

/** Dias que faltam no mês, contando hoje (no último dia, 1). */
export function diasRestantesNoMes(agora: Date): number {
  const ultimoDia = new Date(agora.getFullYear(), agora.getMonth() + 1, 0).getDate();
  return ultimoDia - agora.getDate() + 1;
}

/** Divide a sobra do mês pelos dias que faltam. Sobra negativa vira 0: não existe "gastar menos que nada". */
export function livrePorDia(sobraCentavos: Centavos, agora: Date): Centavos {
  return sobraCentavos > 0 ? Math.floor(sobraCentavos / diasRestantesNoMes(agora)) : 0;
}
