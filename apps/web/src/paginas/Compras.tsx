import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { Aviso, Campo, Carregamento, Titulo, Vazio } from "../componentes/basicos";
import { formatarMes, formatarReais, reaisParaCentavos } from "../formatacao";
import { useState, type FormEvent } from "react";

export function Compras({ mesAtual }: { mesAtual: string }) {
  const { dados, carregando, erro, recarregar } = usarDados(async () => ({
    parcelas: await api.listarParcelas(),
    contas: await api.listarContas(),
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

  function cadastrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const campos = new FormData(formulario);
    const valor = reaisParaCentavos(String(campos.get("valor")));
    if (valor === null) return setProblema("Digite o valor da parcela, por exemplo 59,90");
    const pessoa = String(campos.get("divisao")).trim();
    void executar(async () => {
      await api.cadastrarCompra({
        contaId: Number(campos.get("conta")),
        descricao: String(campos.get("descricao")),
        valorParcelaCentavos: valor,
        totalParcelas: Number(campos.get("parcelas")),
        primeiroMes: String(campos.get("primeiroMes")),
        ...(pessoa ? { divisao: { pessoa } } : {}),
      });
      formulario.reset();
    });
  }

  return (
    <>
      <Titulo>Compras parceladas</Titulo>
      {problema && <Aviso>{problema}</Aviso>}
      <Carregamento carregando={carregando} erro={erro}>
        {dados && (
          <>
            {dados.parcelas.length === 0 ? (
              <Vazio>Nenhuma compra parcelada cadastrada.</Vazio>
            ) : (
              <div className="grupo"><table>
                <thead>
                  <tr><th>Compra</th><th>Conta</th><th>Parcela</th><th>Termina em</th><th>Faltam</th><th>Este mês</th><th /></tr>
                </thead>
                <tbody>
                  {dados.parcelas.map((p) => {
                    const temParcelaNoMes = p.primeiroMes <= mesAtual && mesAtual <= p.ultimoMes;
                    const pagamento = dados.pagamentos.find((x) => x.origem === "compra" && x.origemId === p.compraId && x.mes === mesAtual);
                    return (
                      <tr key={p.compraId}>
                        <td>{p.descricao}</td>
                        <td>{p.conta}</td>
                        <td>{formatarReais(p.valorParcelaCentavos)}</td>
                        <td>{formatarMes(p.ultimoMes)}</td>
                        <td>{p.parcelasRestantes}/{p.totalParcelas}</td>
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
              </table></div>
            )}

            <h2>Nova compra</h2>
            {dados.contas.length === 0 ? (
              <Vazio>Cadastre uma conta (cartão) em “Cadastros” antes de registrar compras.</Vazio>
            ) : (
              <form className="formulario" onSubmit={cadastrar}>
                <Campo rotulo="Descrição"><input name="descricao" required maxLength={120} /></Campo>
                <Campo rotulo="Conta">
                  <select name="conta">{dados.contas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>
                </Campo>
                <Campo rotulo="Valor da parcela (R$)"><input name="valor" inputMode="decimal" placeholder="59,90" required /></Campo>
                <Campo rotulo="Nº de parcelas"><input name="parcelas" type="number" min={1} max={120} defaultValue={1} required /></Campo>
                <Campo rotulo="Primeira parcela em"><input name="primeiroMes" type="month" defaultValue={mesAtual} required /></Campo>
                <Campo rotulo="Dividir com (opcional)"><input name="divisao" placeholder="Nome da pessoa" maxLength={120} /></Campo>
                <button className="primario" type="submit">Cadastrar</button>
              </form>
            )}
          </>
        )}
      </Carregamento>
    </>
  );
}
