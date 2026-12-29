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
  cartoes: Array<Pick<FaturaDaConta, "nome" | "diaVencimento" | "faturaCentavos" | "pendenteCentavos">>;
}
