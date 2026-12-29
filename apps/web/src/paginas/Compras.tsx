import type { ParcelaDeCompra } from "@financas/core";
import { useState, type ReactNode } from "react";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { usarVisoes } from "../api/usar-visoes";
import { Aviso, Carregamento, Titulo, Vazio } from "../componentes/basicos";
import { BarraDeVisoes } from "../componentes/BarraDeVisoes";
import { formatarMes, formatarReais } from "../formatacao";
import { filtrarEOrdenar, proximaOrdem, type ColunaDefinida } from "../visoes";

function descreverParcelaAtual(p: ParcelaDeCompra, mesAtual: string): string {
  if (p.parcelaAtual !== null) return `${p.parcelaAtual} de ${p.totalParcelas}`;
  return mesAtual < p.primeiroMes ? `Começa em ${formatarMes(p.primeiroMes)}` : "Concluída";
}

export function Compras({ mesAtual }: { mesAtual: string }) {
  const { dados, carregando, erro, recarregar } = usarDados(async () => ({
    parcelas: await api.listarParcelas(),
    pagamentos: await api.listarPagamentos(),
  }));
  const [problema, setProblema] = useState<string>();

  const pagamentoDoMes = (compraId: number) => dados?.pagamentos.find((x) => x.origem === "compra" && x.origemId === compraId && x.mes === mesAtual);
  const colunas: Array<ColunaDefinida<ParcelaDeCompra>> = [
    { id: "compra", titulo: "Compra", valor: (p) => p.descricao },
    { id: "categoria", titulo: "Categoria", valor: (p) => p.categoria ?? "", texto: (p) => p.categoria ?? "sem categoria" },
    { id: "conta", titulo: "Conta", valor: (p) => p.conta },
    { id: "parcela", titulo: "Parcela", valor: (p) => p.valorParcelaCentavos, texto: (p) => formatarReais(p.valorParcelaCentavos) },
    { id: "atual", titulo: "Parcela atual", valor: (p) => p.parcelaAtual ?? 0, texto: (p) => descreverParcelaAtual(p, mesAtual) },
    { id: "termina", titulo: "Termina em", valor: (p) => p.ultimoMes, texto: (p) => formatarMes(p.ultimoMes) },
    { id: "mes", titulo: "Este mês", valor: (p) => (pagamentoDoMes(p.compraId) ? 1 : 0), texto: (p) => (pagamentoDoMes(p.compraId) ? "paga" : "") },
  ];
  const ids = colunas.map((c) => c.id);
  const visoes = usarVisoes("compras.tabela", ids, ids);

  async function executar(acao: () => Promise<unknown>) {
    try {
      setProblema(undefined);
      await acao();
      await recarregar();
    } catch (e) {
      setProblema((e as Error).message);
    }
  }

  const linhas = dados ? filtrarEOrdenar(dados.parcelas, colunas, visoes.visao) : [];

  return (
    <>
      <Titulo>Compras parceladas</Titulo>
      {problema && <Aviso>{problema}</Aviso>}
      <Carregamento carregando={carregando} erro={erro}>
        {dados &&
          (dados.parcelas.length === 0 ? (
            <Vazio>Nenhuma compra parcelada ainda. Use “Novo” (Ctrl+N) para cadastrar a primeira.</Vazio>
          ) : (
            <>
              <BarraDeVisoes visoes={visoes} colunas={colunas} escolherColunas placeholderDoFiltro="Filtrar compras" />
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
                          <button className="chip pago" onClick={() => executar(() => api.desfazerPagamento(pagamento.id))} title="Desfazer">Paga ✓</button>
                        ) : (
                          <button className="chip" onClick={() => executar(() => api.registrarPagamento({ origem: "compra", origemId: p.compraId, mes: mesAtual }))}>Marcar paga</button>
                        ),
                      };
                      return (
                        <tr key={p.compraId}>
                          {visoes.visao.colunas.map((id) => <td key={id}>{celulas[id]}</td>)}
                          <td>
                            <button className="link-perigo" onClick={() => confirm(`Apagar "${p.descricao}"? Isso apaga também o valor a receber ligado a ela.`) && executar(() => api.removerCompra(p.compraId))}>Apagar</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {linhas.length === 0 && <Vazio>Nenhuma compra com esse filtro.</Vazio>}
              </div>
            </>
          ))}
      </Carregamento>
    </>
  );
}
