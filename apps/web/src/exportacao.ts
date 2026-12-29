import { api } from "./api/cliente";
import { centavosParaPlanilha, paraCsv } from "./csv";
import { formatarMes } from "./formatacao";

export type TipoDeExportacao = "compras" | "a-receber" | "projecao";

interface Arquivo {
  nome: string;
  conteudo: string;
}

const ROTULO_DO_STATUS = { pago: "pago", pendente: "pendente", atrasado: "atrasado" } as const;

export async function montarExportacao(tipo: TipoDeExportacao, hoje: string): Promise<Arquivo> {
  if (tipo === "compras") {
    const parcelas = await api.listarParcelas();
    return {
      nome: `compras-${hoje}.csv`,
      conteudo: paraCsv(
        ["Compra", "Categoria", "Conta", "Valor da parcela", "Total de parcelas", "Parcela atual", "Parcelas restantes", "Primeira parcela", "Última parcela"],
        parcelas.map((p) => [p.descricao, p.categoria ?? "", p.conta, centavosParaPlanilha(p.valorParcelaCentavos), p.totalParcelas, p.parcelaAtual ?? "", p.parcelasRestantes, formatarMes(p.primeiroMes), formatarMes(p.ultimoMes)]),
      ),
    };
  }
  if (tipo === "a-receber") {
    const recebiveis = await api.listarRecebiveis();
    return {
      nome: `a-receber-${hoje}.csv`,
      conteudo: paraCsv(
        ["Pessoa", "Descrição", "Parcela", "Mês", "Valor da parcela", "Situação"],
        recebiveis.flatMap((r) => r.parcelas.map((p) => [r.pessoa, r.descricao, `${p.numero}/${r.totalParcelas}`, formatarMes(p.mes), centavosParaPlanilha(r.valorParcelaCentavos), ROTULO_DO_STATUS[p.status]])),
      ),
    };
  }
  const meses = await api.projecao(12);
  return {
    nome: `projecao-${hoje}.csv`,
    conteudo: paraCsv(
      ["Mês", "Rendas", "A receber", "Faturas", "Gastos fixos", "Sobra", "Acumulado"],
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
