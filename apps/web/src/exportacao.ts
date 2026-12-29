import { api } from "./api/cliente";
import { centavosParaPlanilha, paraCsv } from "./csv";
import { formatarMes } from "./formatacao";
import { t } from "./i18n-nucleo";

export type TipoDeExportacao = "compras" | "a-receber" | "projecao";

interface Arquivo {
  nome: string;
  conteudo: string;
}

export async function montarExportacao(tipo: TipoDeExportacao, hoje: string): Promise<Arquivo> {
  if (tipo === "compras") {
    const parcelas = await api.listarParcelas();
    return {
      nome: `${t("compras")}-${hoje}.csv`,
      conteudo: paraCsv(
        [t("Compra"), t("Categoria"), t("Conta"), t("Valor da parcela"), t("Total de parcelas"), t("Parcela atual"), t("Parcelas restantes"), t("Primeira parcela"), t("Última parcela")],
        parcelas.map((p) => [p.descricao, p.categoria ?? "", p.conta, centavosParaPlanilha(p.valorParcelaCentavos), p.totalParcelas, p.parcelaAtual ?? "", p.parcelasRestantes, formatarMes(p.primeiroMes), formatarMes(p.ultimoMes)]),
      ),
    };
  }
  if (tipo === "a-receber") {
    const recebiveis = await api.listarRecebiveis();
    return {
      nome: `${t("a-receber")}-${hoje}.csv`,
      conteudo: paraCsv(
        [t("Pessoa"), t("Descrição"), t("Parcela"), t("Mês"), t("Valor da parcela"), t("Situação")],
        recebiveis.flatMap((r) => r.parcelas.map((p) => [r.pessoa, r.descricao, `${p.numero}/${r.totalParcelas}`, formatarMes(p.mes), centavosParaPlanilha(r.valorParcelaCentavos), t(p.status)])),
      ),
    };
  }
  const meses = await api.projecao(12);
  return {
    nome: `${t("projecao")}-${hoje}.csv`,
    conteudo: paraCsv(
      [t("Mês"), t("Rendas"), t("A receber"), t("Faturas"), t("Gastos fixos"), t("Sobra"), t("Acumulado")],
      meses.map((m) => [formatarMes(m.mes), m.rendas, m.recebiveis, m.faturas, m.gastosFixos, m.sobra, m.acumulado].map((v, i) => (i === 0 ? v : centavosParaPlanilha(v as number)))),
    ),
  };
}

/** Baixa o arquivo pelo navegador (no app desktop, abre o diálogo de salvar). */
export function baixar({ nome, conteudo }: Arquivo): void {
  const url = URL.createObjectURL(new Blob([conteudo], { type: "text/csv;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: nome });
  link.click();
  URL.revokeObjectURL(url);
}
