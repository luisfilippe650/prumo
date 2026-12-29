import { somarMeses, type ParcelaDeCompra } from "@financas/core";
import { useState, type ReactNode } from "react";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { usarVisoes } from "../api/usar-visoes";
import { Aviso, Carregamento, Titulo, Vazio } from "../componentes/basicos";
import { ImportarExtrato } from "../componentes/ImportarExtrato";
import { BarraDeVisoes } from "../componentes/BarraDeVisoes";
import { formatarMes, formatarReais } from "../formatacao";
import { filtrarEOrdenar, proximaOrdem, type ColunaDefinida } from "../visoes";
import { t } from "../i18n";

function descreverParcelaAtual(p: ParcelaDeCompra, mesAtual: string): string {
  if (p.parcelaAtual !== null) return t("{atual} de {total}", { atual: p.parcelaAtual, total: p.totalParcelas });
  return mesAtual < p.primeiroMes ? t("Começa em {mes}", { mes: formatarMes(p.primeiroMes) }) : t("Concluída");
}

export function Compras({ mesAtual }: { mesAtual: string }) {
  const { dados, carregando, erro, recarregar } = usarDados(async () => ({
    parcelas: await api.listarParcelas(),
    pagamentos: await api.listarPagamentos(),
  }));
  const [problema, setProblema] = useState<string>();
  const [aviso, setAviso] = useState<string>();

  /** Vira um gasto fixo mensal a partir do mês seguinte, mantendo a categoria da compra. */
  async function repetirTodoMes(p: ParcelaDeCompra) {
    const categoria = p.categoria ? (await api.listarCategorias()).find((c) => c.nome === p.categoria) : undefined;
    await api.criarLancamentoFixo({ nome: p.descricao, tipo: "gasto", valorCentavos: p.valorParcelaCentavos, mesInicio: somarMeses(mesAtual, 1), mesFim: null, categoriaId: categoria?.id ?? null });
    setAviso(t("“{nome}” será repetida todo mês a partir do mês que vem. Veja em Cadastros.", { nome: p.descricao }));
  }

  const pagamentoDoMes = (compraId: number) => dados?.pagamentos.find((x) => x.origem === "compra" && x.origemId === compraId && x.mes === mesAtual);
  const colunas: Array<ColunaDefinida<ParcelaDeCompra>> = [
    { id: "compra", titulo: t("Compra"), valor: (p) => p.descricao },
    { id: "categoria", titulo: t("Categoria"), valor: (p) => p.categoria ?? "", texto: (p) => p.categoria ?? t("sem categoria") },
    { id: "conta", titulo: t("Conta"), valor: (p) => p.conta },
    { id: "parcela", titulo: t("Parcela"), valor: (p) => p.valorParcelaCentavos, texto: (p) => formatarReais(p.valorParcelaCentavos) },
    { id: "atual", titulo: t("Parcela atual"), valor: (p) => p.parcelaAtual ?? 0, texto: (p) => descreverParcelaAtual(p, mesAtual) },
    { id: "termina", titulo: t("Termina em"), valor: (p) => p.ultimoMes, texto: (p) => formatarMes(p.ultimoMes) },
    { id: "mes", titulo: t("Este mês"), valor: (p) => (pagamentoDoMes(p.compraId) ? 1 : 0), texto: (p) => (pagamentoDoMes(p.compraId) ? t("paga") : "") },
  ];
  const ids = colunas.map((c) => c.id);
  const visoes = usarVisoes("compras.tabela", ids, ids);

  async function executar(acao: () => Promise<unknown>) {
    try {
      setProblema(undefined);
      setAviso(undefined);
      await acao();
      await recarregar();
    } catch (e) {
      setProblema((e as Error).message);
    }
  }

  const linhas = dados ? filtrarEOrdenar(dados.parcelas, colunas, visoes.visao) : [];

  return (
    <>
      <Titulo>{t("Compras parceladas")}</Titulo>
      {problema && <Aviso>{problema}</Aviso>}
      {aviso && <p className="ajuda" role="status">{aviso}</p>}
      <Carregamento carregando={carregando} erro={erro}>
        {dados &&
          (dados.parcelas.length === 0 ? (
            <Vazio>{t("Nenhuma compra parcelada ainda. Use “Novo” (Ctrl+N) para cadastrar a primeira.")}</Vazio>
          ) : (
            <>
              <BarraDeVisoes visoes={visoes} colunas={colunas} escolherColunas placeholderDoFiltro={t("Filtrar compras")} />
              <div className="grupo">
                <table>
                  <thead>
                    <tr>
                      {visoes.visao.colunas.map((id) => {
                        const ordem = visoes.visao.ordem?.coluna === id ? visoes.visao.ordem.direcao : null;
                        return (
                          <th key={id} aria-sort={ordem === "asc" ? "ascending" : ordem === "desc" ? "descending" : "none"}>
                            <button className="cabecalho-ordenavel" onClick={() => visoes.mudar({ ordem: proximaOrdem(visoes.visao.ordem, id) })}>
                              {colunas.find((c) => c.id === id)?.titulo}{ordem === "asc" ? " ↑" : ordem === "desc" ? " ↓" : ""}
                            </button>
                          </th>
                        );
                      })}
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {linhas.map((p) => {
                      const temParcelaNoMes = p.primeiroMes <= mesAtual && mesAtual <= p.ultimoMes;
                      const pagamento = pagamentoDoMes(p.compraId);
                      const celulas: Record<string, ReactNode> = {
                        compra: p.descricao,
                        categoria: p.categoria ?? "—",
                        conta: p.conta,
                        parcela: formatarReais(p.valorParcelaCentavos),
                        atual: descreverParcelaAtual(p, mesAtual),
                        termina: formatarMes(p.ultimoMes),
                        mes: !temParcelaNoMes ? "—" : pagamento ? (
                          <button className="chip pago" onClick={() => executar(() => api.desfazerPagamento(pagamento.id))} title={t("Desfazer")}>{t("Paga ✓")}</button>
                        ) : (
                          <button className="chip" onClick={() => executar(() => api.registrarPagamento({ origem: "compra", origemId: p.compraId, mes: mesAtual }))}>{t("Marcar paga")}</button>
                        ),
                      };
                      return (
                        <tr key={p.compraId}>
                          {visoes.visao.colunas.map((id) => <td key={id}>{celulas[id]}</td>)}
                          <td className="acoes-da-linha">
                            <button className="link-discreto" onClick={() => executar(() => repetirTodoMes(p))}>{t("Repetir todo mês")}</button>
                            <button className="link-perigo" onClick={() => confirm(t("Apagar \"{nome}\"? Isso apaga também o valor a receber ligado a ela.", { nome: p.descricao })) && executar(() => api.removerCompra(p.compraId))}>{t("Apagar")}</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {linhas.length === 0 && <Vazio>{t("Nenhuma compra com esse filtro.")}</Vazio>}
              </div>
            </>
          ))}
      </Carregamento>
      <ImportarExtrato aoImportar={() => void recarregar()} />
    </>
  );
}
