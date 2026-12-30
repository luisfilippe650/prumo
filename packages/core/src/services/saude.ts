import { listarMeses, somarMeses, type Mes } from "../dominio/mes";
import type { Categoria, Centavos, Conta, DadosFinanceiros } from "../dominio/tipos";
import { faturasPorConta } from "./faturas-por-conta";
import { gastosPorCategoria } from "./gastos-por-categoria";
import { mesDaUltimaParcela } from "./parcelas";
import { projetar, resumoDoMes } from "./projecao";

export type NivelDeSaude = "saudavel" | "atencao" | "critico";

export interface SaudeFinanceira {
  mes: Mes;
  rendaCentavos: Centavos;
  gastosCentavos: Centavos;
  sobraCentavos: Centavos;
  /** Quanto da renda já está comprometido (faturas + gastos fixos), em %. null sem renda cadastrada. */
  comprometidoPercentual: number | null;
  /** Parte da renda que ficou livre, em %. Negativa quando o mês fecha no vermelho. */
  taxaDePoupancaPercentual: number | null;
  /** Só as parcelas de compras, em % da renda. */
  parcelasPercentual: number | null;
  /** Quantos meses de gastos o acumulado cobre. null sem gastos. */
  mesesDeFolga: number | null;
  nivel: NivelDeSaude;
  /** Os últimos meses até este, para ver a tendência. */
  tendencia: Array<{ mes: Mes; gastosCentavos: Centavos; sobraCentavos: Centavos }>;
  /** Parcelamentos que terminam nos próximos 3 meses e liberam esse valor na renda. */
  parcelasQueTerminamLogo: Array<{ descricao: string; ultimoMes: Mes; valorParcelaCentavos: Centavos }>;
}

const MESES_DE_TENDENCIA = 6;
const percentual = (parte: Centavos, todo: Centavos) => (todo > 0 ? Math.round((parte / todo) * 100) : null);

function nivelDe(comprometido: number | null, sobra: Centavos): NivelDeSaude {
  if (sobra < 0 || (comprometido !== null && comprometido >= 90)) return "critico";
  if (comprometido !== null && comprometido >= 70) return "atencao";
  return "saudavel";
}

export function saudeFinanceira(dados: DadosFinanceiros, mes: Mes, mesAtual: Mes): SaudeFinanceira {
  const resumos = projetar(dados, somarMeses(mes, -(MESES_DE_TENDENCIA - 1)), MESES_DE_TENDENCIA, mesAtual);
  const atual = resumos[resumos.length - 1];
  const gastos = atual.faturas + atual.gastosFixos;
  const comprometido = percentual(gastos, atual.rendas);

  return {
    mes,
    rendaCentavos: atual.rendas,
    gastosCentavos: gastos,
    sobraCentavos: atual.sobra,
    comprometidoPercentual: comprometido,
    taxaDePoupancaPercentual: atual.rendas > 0 ? Math.round(((atual.rendas - gastos) / atual.rendas) * 100) : null,
    parcelasPercentual: percentual(atual.faturas, atual.rendas),
    mesesDeFolga: gastos > 0 ? Math.round((atual.acumulado / gastos) * 10) / 10 : null,
    nivel: nivelDe(comprometido, atual.sobra),
    tendencia: resumos.map((r) => ({ mes: r.mes, gastosCentavos: r.faturas + r.gastosFixos, sobraCentavos: r.sobra })),
    parcelasQueTerminamLogo: dados.compras
      .map((c) => ({ descricao: c.descricao, ultimoMes: mesDaUltimaParcela(c), valorParcelaCentavos: c.valorParcelaCentavos }))
      .filter((c) => c.ultimoMes >= mes && c.ultimoMes <= somarMeses(mes, 3))
      .sort((a, b) => a.ultimoMes.localeCompare(b.ultimoMes)),
  };
}

export interface Agravante {
  nome: string;
  valorCentavos: Centavos;
  /** Média dos meses de comparação. */
  mediaCentavos: Centavos;
  /** Quanto passou da média. */
  diferencaCentavos: Centavos;
}

export interface Agravantes {
  mes: Mes;
  /** Meses usados como base (os anteriores, que já têm dados). */
  mesesDeComparacao: Mes[];
  totalCentavos: Centavos;
  mediaCentavos: Centavos;
  diferencaCentavos: Centavos;
  categorias: Agravante[];
  cartoes: Agravante[];
  /** Compras e gastos fixos que começam neste mês: costumam explicar a alta. */
  novidades: Array<{ descricao: string; valorCentavos: Centavos }>;
  /** As maiores parcelas do mês, para ver o que mais pesa mesmo sem ser novo. */
  maioresParcelas: Array<{ descricao: string; conta: string; valorCentavos: Centavos }>;
}

const MESES_DE_COMPARACAO = 3;
const MAXIMO_POR_LISTA = 5;

function compararComMedia(atual: Map<string, Centavos>, anteriores: Array<Map<string, Centavos>>): Agravante[] {
  const nomes = new Set([...atual.keys(), ...anteriores.flatMap((m) => [...m.keys()])]);
  return [...nomes]
    .map((nome) => {
      const valorCentavos = atual.get(nome) ?? 0;
      const mediaCentavos = Math.round(anteriores.reduce((t, m) => t + (m.get(nome) ?? 0), 0) / anteriores.length);
      return { nome, valorCentavos, mediaCentavos, diferencaCentavos: valorCentavos - mediaCentavos };
    })
    .filter((a) => a.diferencaCentavos > 0)
    .sort((a, b) => b.diferencaCentavos - a.diferencaCentavos)
    .slice(0, MAXIMO_POR_LISTA);
}

/** O que fez o mês pesar mais do que o costume: compara com a média dos 3 meses anteriores. */
export function agravantes(dados: DadosFinanceiros, categorias: Categoria[], contas: Conta[], mes: Mes, mesAtual: Mes): Agravantes {
  const mesesDeComparacao = listarMeses(somarMeses(mes, -MESES_DE_COMPARACAO), MESES_DE_COMPARACAO);
  const gastoDe = (m: Mes) => {
    const r = resumoDoMes(dados, m, mesAtual);
    return r.faturas + r.gastosFixos;
  };
  const porCategoria = (m: Mes) => new Map(gastosPorCategoria(dados, categorias, m).map((g) => [g.nome, g.valorCentavos]));
  const porCartao = (m: Mes) => new Map(faturasPorConta(dados, contas, m).map((f) => [f.nome, f.faturaCentavos]));

  const total = gastoDe(mes);
  const media = Math.round(mesesDeComparacao.reduce((t, m) => t + gastoDe(m), 0) / mesesDeComparacao.length);
  const nomeDaConta = new Map(contas.map((c) => [c.id, c.nome]));

  return {
    mes,
    mesesDeComparacao,
    totalCentavos: total,
    mediaCentavos: media,
    diferencaCentavos: total - media,
    categorias: compararComMedia(porCategoria(mes), mesesDeComparacao.map(porCategoria)),
    cartoes: compararComMedia(porCartao(mes), mesesDeComparacao.map(porCartao)),
    novidades: [
      ...dados.compras.filter((c) => c.primeiroMes === mes).map((c) => ({ descricao: c.descricao, valorCentavos: c.valorParcelaCentavos })),
      ...dados.lancamentosFixos.filter((l) => l.tipo === "gasto" && l.mesInicio === mes).map((l) => ({ descricao: l.nome, valorCentavos: l.valorCentavos })),
    ].sort((a, b) => b.valorCentavos - a.valorCentavos).slice(0, MAXIMO_POR_LISTA),
    maioresParcelas: dados.compras
      .filter((c) => c.primeiroMes <= mes && mes <= mesDaUltimaParcela(c))
      .map((c) => ({ descricao: c.descricao, conta: nomeDaConta.get(c.contaId) ?? "", valorCentavos: c.valorParcelaCentavos }))
      .sort((a, b) => b.valorCentavos - a.valorCentavos)
      .slice(0, MAXIMO_POR_LISTA),
  };
}
