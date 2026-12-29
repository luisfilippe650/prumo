import { somarMeses, type Mes } from "../dominio/mes";
import type { OrigemPagamento, Pagamento, Parcelado } from "../dominio/tipos";
import { numeroDaParcela } from "./parcelas";

export function parcelaFoiPaga(pagamentos: Pagamento[], origem: OrigemPagamento, origemId: number, mes: Mes): boolean {
  return pagamentos.some((p) => p.origem === origem && p.origemId === origemId && p.mes === mes);
}

export type StatusDaParcela = "pago" | "pendente" | "atrasado";

export interface ParcelaComStatus {
  numero: number;
  mes: Mes;
  status: StatusDaParcela;
}

/** Pago se há pagamento; atrasado se o mês já passou sem pagamento; senão pendente. */
export function parcelasComStatus(
  item: { id: number } & Parcelado,
  origem: OrigemPagamento,
  pagamentos: Pagamento[],
  mesAtual: Mes,
): ParcelaComStatus[] {
  return Array.from({ length: item.totalParcelas }, (_, indice) => {
    const mes = somarMeses(item.primeiroMes, indice);
    const numero = numeroDaParcela(item, mes) as number;
    const status: StatusDaParcela = parcelaFoiPaga(pagamentos, origem, item.id, mes)
      ? "pago"
      : mes < mesAtual
        ? "atrasado"
        : "pendente";
    return { numero, mes, status };
  });
}
