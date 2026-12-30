import { somarMeses, type Mes } from "../dominio/mes";
import type { Centavos, OrigemPagamento, Pagamento, Parcelado } from "../dominio/tipos";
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

export type SituacaoGeral = "quitado" | "atrasado" | "em_dia";

export interface SituacaoDoRecebivel {
  pagas: number;
  atrasadas: number;
  pendentes: number;
  faltaReceberCentavos: Centavos;
  /** Quitado se tudo foi pago; atrasado se alguma parcela venceu sem pagamento; senão em dia. */
  situacao: SituacaoGeral;
}

export function resumirSituacao(parcelas: ParcelaComStatus[], valorParcelaCentavos: Centavos): SituacaoDoRecebivel {
  const contar = (status: StatusDaParcela) => parcelas.filter((p) => p.status === status).length;
  const pagas = contar("pago");
  const atrasadas = contar("atrasado");
  const pendentes = contar("pendente");
  const situacao: SituacaoGeral = atrasadas > 0 ? "atrasado" : pendentes > 0 ? "em_dia" : "quitado";
  return { pagas, atrasadas, pendentes, faltaReceberCentavos: (atrasadas + pendentes) * valorParcelaCentavos, situacao };
}
