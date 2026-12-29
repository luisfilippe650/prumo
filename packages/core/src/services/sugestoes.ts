import type { Mes } from "../dominio/mes";
import type { Categoria, Centavos, Conta, DadosFinanceiros } from "../dominio/tipos";
import { faturasPorConta } from "./faturas-por-conta";
import { gastosPorCategoria } from "./gastos-por-categoria";
import { itensComParcelaNoMes } from "./parcelas";
import { resumoDoMes } from "./projecao";
import { agravantes, saudeFinanceira } from "./saude";

export type TipoDeSugestao = "alerta" | "dica" | "positivo";

/** Códigos fixos: a tela traduz cada um, e o Claude lê `mensagem` (em português) e `dados`. */
export type CodigoDeSugestao =
  | "no_vermelho"
  | "renda_apertada"
  | "muito_parcelamento"
  | "gasto_fixo_alto"
  | "categoria_concentra"
  | "mes_acima_da_media"
  | "cartao_concentra"
  | "reserva_baixa"
  | "recebiveis_atrasados"
  | "parcelas_terminando"
  | "tudo_certo";

export interface Sugestao {
  codigo: CodigoDeSugestao;
  tipo: TipoDeSugestao;
  /** 3 pede ação já, 1 é só uma dica. Positivos ficam em 0. */
  gravidade: 0 | 1 | 2 | 3;
  mensagem: string;
  dados: Record<string, string | number>;
}

// Limites das regras, em % da renda (ou da parte indicada).
const PARCELAS_ALTAS = 30;
const FIXOS_ALTOS = 50;
const RENDA_APERTADA = 70;
const CATEGORIA_CONCENTRA = 35;
const CARTAO_CONCENTRA = 60;
const MES_ACIMA_DA_MEDIA = 15;
const RESERVA_BAIXA_EM_MESES = 1;

const reais = (centavos: Centavos) => `R$ ${(centavos / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const percentualDe = (parte: Centavos, todo: Centavos) => (todo > 0 ? Math.round((parte / todo) * 100) : 0);

/**
 * Lê o mês e aponta o que mais pesa na saúde financeira, com a causa e o caminho:
 * parcelamentos demais, gastos fixos altos, uma categoria ou cartão dominando, mês fora do costume.
 * São regras fixas e explicáveis (nada sai do computador); o Claude pode transformá-las em plano.
 */
export function sugestoes(dados: DadosFinanceiros, categorias: Categoria[], contas: Conta[], mes: Mes, mesAtual: Mes): Sugestao[] {
  const saude = saudeFinanceira(dados, mes, mesAtual);
  const resumo = resumoDoMes(dados, mes, mesAtual);
  const lista: Sugestao[] = [];
  const adicionar = (s: Sugestao) => lista.push(s);

  if (saude.sobraCentavos < 0) {
    const excesso = -saude.sobraCentavos;
    adicionar({ codigo: "no_vermelho", tipo: "alerta", gravidade: 3, dados: { excessoCentavos: excesso }, mensagem: `O mês fecha no vermelho em ${reais(excesso)}. Reduza gastos ou adie compras para fechar no positivo.` });
  } else if (saude.comprometidoPercentual !== null && saude.comprometidoPercentual >= RENDA_APERTADA) {
    adicionar({ codigo: "renda_apertada", tipo: "alerta", gravidade: 2, dados: { percentual: saude.comprometidoPercentual }, mensagem: `${saude.comprometidoPercentual}% da renda já está comprometida. Evite novos gastos até o mês acabar.` });
  }

  const parcelasNoMes = itensComParcelaNoMes(dados.compras, mes);
  if (saude.parcelasPercentual !== null && saude.parcelasPercentual >= PARCELAS_ALTAS) {
    adicionar({
      codigo: "muito_parcelamento", tipo: "alerta", gravidade: 2,
      dados: { percentual: saude.parcelasPercentual, quantidade: parcelasNoMes.length, valorCentavos: resumo.faturas },
      mensagem: `Os parcelamentos pesam ${saude.parcelasPercentual}% da renda (${parcelasNoMes.length} compras, ${reais(resumo.faturas)}). Evite parcelar novas compras até esse peso baixar.`,
    });
  }

  const fixosPercentual = percentualDe(resumo.gastosFixos, resumo.rendas);
  if (resumo.rendas > 0 && fixosPercentual >= FIXOS_ALTOS) {
    adicionar({ codigo: "gasto_fixo_alto", tipo: "alerta", gravidade: 2, dados: { percentual: fixosPercentual, valorCentavos: resumo.gastosFixos }, mensagem: `Os gastos fixos levam ${fixosPercentual}% da renda (${reais(resumo.gastosFixos)}). Reveja assinaturas e contratos que dá para cortar.` });
  }

  const porCategoria = gastosPorCategoria(dados, categorias, mes);
  const gastos = saude.gastosCentavos;
  const maior = porCategoria[0];
  if (maior && porCategoria.length >= 2 && gastos > 0 && percentualDe(maior.valorCentavos, gastos) >= CATEGORIA_CONCENTRA) {
    const pct = percentualDe(maior.valorCentavos, gastos);
    adicionar({ codigo: "categoria_concentra", tipo: "dica", gravidade: 1, dados: { categoria: maior.nome, percentual: pct, valorCentavos: maior.valorCentavos }, mensagem: `${maior.nome} concentra ${pct}% dos gastos do mês (${reais(maior.valorCentavos)}). É onde um corte rende mais.` });
  }

  const faturas = faturasPorConta(dados, contas, mes).filter((f) => f.faturaCentavos > 0);
  const maiorFatura = [...faturas].sort((a, b) => b.faturaCentavos - a.faturaCentavos)[0];
  const totalDasFaturas = faturas.reduce((soma, f) => soma + f.faturaCentavos, 0);
  if (maiorFatura && faturas.length >= 2 && percentualDe(maiorFatura.faturaCentavos, totalDasFaturas) >= CARTAO_CONCENTRA) {
    const pct = percentualDe(maiorFatura.faturaCentavos, totalDasFaturas);
    adicionar({ codigo: "cartao_concentra", tipo: "dica", gravidade: 1, dados: { cartao: maiorFatura.nome, percentual: pct }, mensagem: `O cartão ${maiorFatura.nome} tem ${pct}% das faturas do mês. Vale conferir se o limite e o uso dele fazem sentido.` });
  }

  const comparacao = agravantes(dados, categorias, contas, mes, mesAtual);
  const acima = comparacao.mediaCentavos > 0 ? percentualDe(comparacao.diferencaCentavos, comparacao.mediaCentavos) : 0;
  if (comparacao.diferencaCentavos > 0 && acima >= MES_ACIMA_DA_MEDIA) {
    const culpado = comparacao.categorias[0]?.nome ?? comparacao.novidades[0]?.descricao ?? "";
    adicionar({ codigo: "mes_acima_da_media", tipo: "alerta", gravidade: 2, dados: { percentual: acima, diferencaCentavos: comparacao.diferencaCentavos, principal: culpado }, mensagem: `O mês gasta ${acima}% a mais que a média dos 3 anteriores (${reais(comparacao.diferencaCentavos)}).${culpado ? ` O que mais puxou: ${culpado}.` : ""}` });
  }

  if (saude.mesesDeFolga !== null && saude.rendaCentavos > 0 && saude.mesesDeFolga < RESERVA_BAIXA_EM_MESES) {
    adicionar({ codigo: "reserva_baixa", tipo: "dica", gravidade: 2, dados: { meses: saude.mesesDeFolga }, mensagem: `O acumulado cobre só ${saude.mesesDeFolga} mês de gastos. Crie uma meta de reserva de emergência e guarde um pouco todo mês.` });
  }

  if (resumo.recebiveisAtrasados > 0) {
    adicionar({ codigo: "recebiveis_atrasados", tipo: "alerta", gravidade: 2, dados: { valorCentavos: resumo.recebiveisAtrasados }, mensagem: `${reais(resumo.recebiveisAtrasados)} que outras pessoas deviam já está atrasado. Cobrar isso melhora o caixa sem cortar nada.` });
  }

  if (saude.parcelasQueTerminamLogo.length > 0) {
    const valor = saude.parcelasQueTerminamLogo.reduce((soma, p) => soma + p.valorParcelaCentavos, 0);
    adicionar({ codigo: "parcelas_terminando", tipo: "positivo", gravidade: 0, dados: { quantidade: saude.parcelasQueTerminamLogo.length, valorCentavos: valor, ate: saude.parcelasQueTerminamLogo[saude.parcelasQueTerminamLogo.length - 1].ultimoMes }, mensagem: `${saude.parcelasQueTerminamLogo.length} parcelamento(s) terminam nos próximos meses e liberam ${reais(valor)} por mês.` });
  }

  if (!lista.some((s) => s.tipo !== "positivo") && saude.rendaCentavos > 0) {
    adicionar({ codigo: "tudo_certo", tipo: "positivo", gravidade: 0, dados: {}, mensagem: "Nada preocupante neste mês: os gastos estão dentro do costume e sobra espaço na renda." });
  }

  return lista.sort((a, b) => b.gravidade - a.gravidade);
}
