import { diferencaEmMeses, listarMeses, type Mes } from "../dominio/mes";
import type { Centavos, DadosFinanceiros, LancamentoFixo, Parcelado, TipoLancamento } from "../dominio/tipos";
import { itensComParcelaNoMes } from "./parcelas";
import { parcelaFoiPaga } from "./pagamentos";

export interface ResumoMes {
  mes: Mes;
  rendas: Centavos;
  /** Valores a receber de outras pessoas que entram na sobra deste mês. */
  recebiveis: Centavos;
  /** Valores de meses passados que a outra pessoa ainda não pagou. Não entram na sobra. */
  recebiveisAtrasados: Centavos;
  faturas: Centavos;
  gastosFixos: Centavos;
  sobra: Centavos;
  acumulado: Centavos;
}

type ResumoSemAcumulado = Omit<ResumoMes, "acumulado">;

const somar = (valores: Centavos[]): Centavos => valores.reduce((total, valor) => total + valor, 0);

export function lancamentoEstaAtivo(lancamento: LancamentoFixo, mes: Mes): boolean {
  const jaComecou = lancamento.mesInicio <= mes;
  const aindaNaoAcabou = lancamento.mesFim === null || mes <= lancamento.mesFim;
  return jaComecou && aindaNaoAcabou;
}

function somarFixos(dados: DadosFinanceiros, mes: Mes, tipo: TipoLancamento): Centavos {
  const doTipo = dados.lancamentosFixos.filter((l) => l.tipo === tipo && lancamentoEstaAtivo(l, mes));
  return somar(doTipo.map((l) => l.valorCentavos));
}

function somarParcelas(itens: Parcelado[], mes: Mes): Centavos {
  return somar(itensComParcelaNoMes(itens, mes).map((i) => i.valorParcelaCentavos));
}

/**
 * Um recebível conta na sobra se já foi pago ou se ainda não venceu.
 * Se o mês já passou e ninguém pagou, ele fica de fora e o buraco aparece na projeção.
 */
function dividirRecebiveis(dados: DadosFinanceiros, mes: Mes, mesAtual: Mes) {
  let esperado = 0;
  let atrasado = 0;
  for (const recebivel of itensComParcelaNoMes(dados.recebiveis, mes)) {
    const foiPago = parcelaFoiPaga(dados.pagamentos, "recebivel", recebivel.id, mes);
    if (foiPago || mes >= mesAtual) esperado += recebivel.valorParcelaCentavos;
    else atrasado += recebivel.valorParcelaCentavos;
  }
  return { esperado, atrasado };
}

function resumirMes(dados: DadosFinanceiros, mes: Mes, mesAtual: Mes): ResumoSemAcumulado {
  const rendas = somarFixos(dados, mes, "renda");
  const gastosFixos = somarFixos(dados, mes, "gasto");
  const faturas = somarParcelas(dados.compras, mes);
  const { esperado, atrasado } = dividirRecebiveis(dados, mes, mesAtual);
  const sobra = rendas + esperado - faturas - gastosFixos;
  return { mes, rendas, recebiveis: esperado, recebiveisAtrasados: atrasado, faturas, gastosFixos, sobra };
}

/**
 * Projeta `quantidade` meses a partir de `mesInicial`.
 * O acumulado parte do saldo inicial no mês em que ele foi informado;
 * meses anteriores a esse mês mostram só o saldo inicial.
 */
export function projetar(
  dados: DadosFinanceiros,
  mesInicial: Mes,
  quantidade: number,
  mesAtual: Mes,
): ResumoMes[] {
  const { mes: mesDoSaldo, valorCentavos: saldo } = dados.saldoInicial;
  const primeiroMesCalculado = mesInicial < mesDoSaldo ? mesInicial : mesDoSaldo;
  const quantidadeTotal = quantidade + diferencaEmMeses(primeiroMesCalculado, mesInicial);

  let acumulado = saldo;
  const resumos: ResumoMes[] = [];
  for (const mes of listarMeses(primeiroMesCalculado, quantidadeTotal)) {
    const resumo = resumirMes(dados, mes, mesAtual);
    if (mes >= mesDoSaldo) acumulado += resumo.sobra;
    resumos.push({ ...resumo, acumulado });
  }
  return resumos.filter((r) => r.mes >= mesInicial);
}

export function resumoDoMes(dados: DadosFinanceiros, mes: Mes, mesAtual: Mes): ResumoMes {
  return projetar(dados, mes, 1, mesAtual)[0];
}
