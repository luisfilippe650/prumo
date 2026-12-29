import type { ParcelaDeCompra } from "@financas/core";
import { useState } from "react";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { Aviso, Carregamento, Titulo, Vazio } from "../componentes/basicos";
import { formatarMes, formatarReais } from "../formatacao";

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

  async function executar(acao: () => Promise<unknown>) {
    try {
      setProblema(undefined);
      await acao();
      await recarregar();
    } catch (e) {
      setProblema((e as Error).message);
    }
  }

  return (
    <>
      <Titulo>Compras parceladas</Titulo>
      {problema && <Aviso>{problema}</Aviso>}
      <Carregamento carregando={carregando} erro={erro}>
        {dados &&
          (dados.parcelas.length === 0 ? (
            <Vazio>Nenhuma compra parcelada ainda. Use “Novo” (Ctrl+N) para cadastrar a primeira.</Vazio>
          ) : (
            <div className="grupo">
              <table>
                <thead>
                  <tr><th>Compra</th><th>Categoria</th><th>Conta</th><th>Parcela</th><th>Parcela atual</th><th>Termina em</th><th>Este mês</th><th /></tr>
                </thead>
                <tbody>
                  {dados.parcelas.map((p) => {
                    const temParcelaNoMes = p.primeiroMes <= mesAtual && mesAtual <= p.ultimoMes;
                    const pagamento = dados.pagamentos.find((x) => x.origem === "compra" && x.origemId === p.compraId && x.mes === mesAtual);
                    return (
                      <tr key={p.compraId}>
                        <td>{p.descricao}</td>
                        <td>{p.categoria ?? "—"}</td>
                        <td>{p.conta}</td>
                        <td>{formatarReais(p.valorParcelaCentavos)}</td>
                        <td>{descreverParcelaAtual(p, mesAtual)}</td>
                        <td>{formatarMes(p.ultimoMes)}</td>
                        <td>
                          {!temParcelaNoMes ? "—" : pagamento ? (
                            <button className="chip pago" onClick={() => executar(() => api.desfazerPagamento(pagamento.id))} title="Desfazer">Paga ✓</button>
                          ) : (
                            <button className="chip" onClick={() => executar(() => api.registrarPagamento({ origem: "compra", origemId: p.compraId, mes: mesAtual }))}>Marcar paga</button>
                          )}
                        </td>
                        <td>
                          <button className="link-perigo" onClick={() => confirm(`Apagar "${p.descricao}"? Isso apaga também o valor a receber ligado a ela.`) && executar(() => api.removerCompra(p.compraId))}>Apagar</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}
      </Carregamento>
    </>
  );
}
