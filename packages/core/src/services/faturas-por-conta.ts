import type { Mes } from "../dominio/mes";
import type { Centavos, Conta, DadosFinanceiros } from "../dominio/tipos";
import { parcelaFoiPaga } from "./pagamentos";
import { itensComParcelaNoMes } from "./parcelas";

export interface FaturaDaConta {
  contaId: number;
  nome: string;
  diaVencimento: number;
  /** Soma das parcelas que caem no mês nessa conta. */
  faturaCentavos: Centavos;
  /** Parte da fatura ainda não marcada como paga. */
  pendenteCentavos: Centavos;
  quantidadeDeCompras: number;
}

/** Fatura de cada cartão ou conta no mês, na ordem de cadastro. Contas sem parcelas aparecem com zero. */
export function faturasPorConta(dados: DadosFinanceiros, contas: Conta[], mes: Mes): FaturaDaConta[] {
  const comParcela = itensComParcelaNoMes(dados.compras, mes);
  return contas.map((conta) => {
    const compras = comParcela.filter((c) => c.contaId === conta.id);
    const soma = (lista: typeof compras) => lista.reduce((total, c) => total + c.valorParcelaCentavos, 0);
    const abertas = compras.filter((c) => !parcelaFoiPaga(dados.pagamentos, "compra", c.id, mes));
    return {
      contaId: conta.id,
      nome: conta.nome,
      diaVencimento: conta.diaVencimento,
      faturaCentavos: soma(compras),
      pendenteCentavos: soma(abertas),
      quantidadeDeCompras: compras.length,
    };
  });
}
