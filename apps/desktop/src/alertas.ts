/** Regras dos alertas de gasto: o que avisar e quando. Sem Electron aqui, para testar à vontade. */

export interface ConfiguracaoDeAlertas {
  ligado: boolean;
  /** Percentuais da renda que disparam um aviso (cada um uma vez por mês). */
  avisarEm: number[];
  avisarSobraNegativa: boolean;
  /** Avisa quando uma categoria chega perto (80%) ou passa (100%) do limite do orçamento. */
  avisarOrcamento: boolean;
}

export const LIMITES_POSSIVEIS = [70, 80, 90, 100];

export const ALERTAS_PADRAO: ConfiguracaoDeAlertas = { ligado: false, avisarEm: [80, 100], avisarSobraNegativa: true, avisarOrcamento: true };

export const CHAVE_DOS_ALERTAS = "alertas";

export function validarAlertas(bruto: unknown): ConfiguracaoDeAlertas {
  const lido = (bruto && typeof bruto === "object" ? bruto : {}) as Record<string, unknown>;
  const limites = Array.isArray(lido.avisarEm) ? lido.avisarEm.filter((n): n is number => LIMITES_POSSIVEIS.includes(n as number)) : ALERTAS_PADRAO.avisarEm;
  return {
    ligado: typeof lido.ligado === "boolean" ? lido.ligado : ALERTAS_PADRAO.ligado,
    avisarEm: [...new Set(limites)].sort((a, b) => a - b),
    avisarSobraNegativa: typeof lido.avisarSobraNegativa === "boolean" ? lido.avisarSobraNegativa : ALERTAS_PADRAO.avisarSobraNegativa,
    avisarOrcamento: typeof lido.avisarOrcamento === "boolean" ? lido.avisarOrcamento : ALERTAS_PADRAO.avisarOrcamento,
  };
}

export interface SituacaoDoMes {
  mes: string;
  comprometidoPercentual: number | null;
  sobraCentavos: number;
  /** Uso do limite de cada categoria que tem orçamento. */
  orcamentos?: Array<{ categoriaId: number; nome: string; percentual: number }>;
}

export interface Alerta {
  titulo: string;
  texto: string;
  /** Chaves que passam a valer como "já avisado" quando este alerta for mostrado. */
  marcar: string[];
}

const TEXTOS = {
  pt: {
    limite: (pct: number) => ({ titulo: "Prumo: gastos do mês", texto: `Você já comprometeu ${pct}% da renda deste mês.` }),
    sobra: { titulo: "Prumo: mês no vermelho", texto: "Os gastos passaram da renda deste mês. Abra o Prumo para ver o que pesou." },
    orcamento: (nome: string, pct: number) => ({ titulo: `Prumo: orçamento de ${nome}`, texto: pct >= 100 ? `${nome} passou do limite do mês (${pct}%).` : `${nome} já usou ${pct}% do limite do mês.` }),
  },
  en: {
    limite: (pct: number) => ({ titulo: "Prumo: this month's spending", texto: `You have already committed ${pct}% of this month's income.` }),
    sobra: { titulo: "Prumo: month in the red", texto: "Spending passed this month's income. Open Prumo to see what weighed the most." },
    orcamento: (nome: string, pct: number) => ({ titulo: `Prumo: ${nome} budget`, texto: pct >= 100 ? `${nome} went over this month's limit (${pct}%).` : `${nome} has used ${pct}% of this month's limit.` }),
  },
};

/**
 * Alertas que valem agora e ainda não foram mostrados neste mês.
 * Passando de vários limites de uma vez, avisa só o maior e dá os menores como avisados.
 */
export function alertasPendentes(situacao: SituacaoDoMes, configuracao: ConfiguracaoDeAlertas, jaAvisados: string[], idioma: "pt" | "en"): Alerta[] {
  if (!configuracao.ligado) return [];
  const T = TEXTOS[idioma];
  const alertas: Alerta[] = [];

  if (situacao.comprometidoPercentual !== null) {
    const atingidos = configuracao.avisarEm.filter((limite) => situacao.comprometidoPercentual! >= limite);
    const chaves = atingidos.map((limite) => `${situacao.mes}:limite:${limite}`);
    const maior = atingidos[atingidos.length - 1];
    if (maior !== undefined && !jaAvisados.includes(chaves[chaves.length - 1])) alertas.push({ ...T.limite(maior), marcar: chaves });
  }

  const chaveDaSobra = `${situacao.mes}:sobra`;
  if (configuracao.avisarSobraNegativa && situacao.sobraCentavos < 0 && !jaAvisados.includes(chaveDaSobra)) {
    alertas.push({ ...T.sobra, marcar: [chaveDaSobra] });
  }

  if (configuracao.avisarOrcamento) {
    for (const o of situacao.orcamentos ?? []) {
      const nivel = o.percentual >= 100 ? 100 : o.percentual >= 80 ? 80 : 0;
      const chaves = [80, 100].filter((n) => n <= nivel).map((n) => `${situacao.mes}:orcamento:${o.categoriaId}:${n}`);
      if (nivel > 0 && !jaAvisados.includes(chaves[chaves.length - 1])) alertas.push({ ...T.orcamento(o.nome, o.percentual), marcar: chaves });
    }
  }
  return alertas;
}
