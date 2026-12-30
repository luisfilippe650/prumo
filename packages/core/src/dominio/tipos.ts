import type { Mes } from "./mes";

/** Todo dinheiro é guardado em centavos inteiros: R$ 59,90 vira 5990. */
export type Centavos = number;

export interface Conta {
  id: number;
  nome: string;
  diaVencimento: number;
}

export interface Meta {
  id: number;
  nome: string;
  valorAlvoCentavos: Centavos;
  /** Mês em que a meta deve estar completa. */
  prazo: Mes;
  /** Quanto já foi guardado, somando os "guardei R$ X". */
  guardadoCentavos: Centavos;
}

export interface Categoria {
  id: number;
  nome: string;
}

export type TipoLancamento = "renda" | "gasto";

export interface LancamentoFixo {
  id: number;
  nome: string;
  tipo: TipoLancamento;
  valorCentavos: Centavos;
  mesInicio: Mes;
  mesFim: Mes | null;
  /** Só gastos têm categoria. */
  categoriaId: number | null;
}

/** Qualquer coisa paga em parcelas mensais iguais. */
export interface Parcelado {
  valorParcelaCentavos: Centavos;
  totalParcelas: number;
  primeiroMes: Mes;
}

export interface Compra extends Parcelado {
  id: number;
  contaId: number;
  categoriaId: number | null;
  descricao: string;
}

export interface Recebivel extends Parcelado {
  id: number;
  pessoa: string;
  descricao: string;
  compraId: number | null;
}

export type OrigemPagamento = "compra" | "recebivel";

export interface Pagamento {
  id: number;
  origem: OrigemPagamento;
  origemId: number;
  mes: Mes;
  valorCentavos: Centavos;
  /** Data real do pagamento, "AAAA-MM-DD". */
  data: string;
}

export interface SaldoInicial {
  mes: Mes;
  valorCentavos: Centavos;
}

export type SemId<T> = Omit<T, "id">;

/** Tudo o que a projeção precisa saber, já carregado em memória. */
export interface DadosFinanceiros {
  lancamentosFixos: LancamentoFixo[];
  compras: Compra[];
  recebiveis: Recebivel[];
  pagamentos: Pagamento[];
  saldoInicial: SaldoInicial;
}
