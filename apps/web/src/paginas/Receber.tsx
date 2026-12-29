import { useState, type FormEvent } from "react";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { Aviso, Campo, Carregamento, Titulo, Vazio } from "../componentes/basicos";
import { formatarMes, formatarReais, reaisParaCentavos } from "../formatacao";

export function Receber({ mesAtual }: { mesAtual: string }) {
  const { dados, carregando, erro, recarregar } = usarDados(async () => ({
    recebiveis: await api.listarRecebiveis(),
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
    if (valor === null) return setProblema("Digite o valor da parcela, por exemplo 150,00");
    void executar(async () => {
      await api.cadastrarRecebivel({
        pessoa: String(campos.get("pessoa")),
        descricao: String(campos.get("descricao")),
        valorParcelaCentavos: valor,
        totalParcelas: Number(campos.get("parcelas")),
        primeiroMes: String(campos.get("primeiroMes")),
      });
      formulario.reset();
    });
  }

  return (
    <>
      <Titulo>A receber</Titulo>
      {problema && <Aviso>{problema}</Aviso>}
      <Carregamento carregando={carregando} erro={erro}>
        {dados && (
          <>
            {dados.recebiveis.length === 0 && <Vazio>Ninguém te deve nada por enquanto.</Vazio>}
            {dados.recebiveis.map((r) => (
              <section className="cartao" key={r.id}>
                <header>
                  <div>
                    <strong>{r.pessoa}</strong> · {r.descricao}
                    <small>{r.totalParcelas}x de {formatarReais(r.valorParcelaCentavos)} · termina em {formatarMes(r.ultimoMes)}</small>
                  </div>
                  <button className="link-perigo" onClick={() => confirm(`Apagar o valor a receber de ${r.pessoa}?`) && executar(() => api.removerRecebivel(r.id))}>Apagar</button>
                </header>
                <div className="parcelas">
                  {r.parcelas.map((p) => {
                    const pagamento = dados.pagamentos.find((x) => x.origem === "recebivel" && x.origemId === r.id && x.mes === p.mes);
                    const aoClicar = () =>
                      p.status === "pago" && pagamento
                        ? confirm("Desfazer esse recebimento?") && executar(() => api.desfazerPagamento(pagamento.id))
                        : executar(() => api.registrarPagamento({ origem: "recebivel", origemId: r.id, mes: p.mes }));
                    return (
                      <button key={p.mes} className={`chip ${p.status}`} onClick={aoClicar} title={p.status === "pago" ? "Recebido — clique para desfazer" : "Clique para marcar como recebido"}>
                        {formatarMes(p.mes)} · {p.status}{p.mes === mesAtual ? " · este mês" : ""}
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}

            <h2>Novo valor a receber</h2>
            <form className="formulario" onSubmit={cadastrar}>
              <Campo rotulo="Pessoa"><input name="pessoa" required maxLength={120} /></Campo>
              <Campo rotulo="Descrição"><input name="descricao" required maxLength={120} /></Campo>
              <Campo rotulo="Valor da parcela (R$)"><input name="valor" inputMode="decimal" required /></Campo>
              <Campo rotulo="Nº de parcelas"><input name="parcelas" type="number" min={1} max={120} defaultValue={1} required /></Campo>
              <Campo rotulo="Primeira parcela em"><input name="primeiroMes" type="month" defaultValue={mesAtual} required /></Campo>
              <button className="primario" type="submit">Cadastrar</button>
            </form>
          </>
        )}
      </Carregamento>
    </>
  );
}
