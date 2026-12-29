import type { RecebivelComParcelas, SituacaoDoRecebivel } from "@financas/core";
import { useState, type FormEvent } from "react";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { usarVisoes } from "../api/usar-visoes";
import { BarraDeVisoes } from "../componentes/BarraDeVisoes";
import { filtrarEOrdenar, type ColunaDefinida } from "../visoes";
import { Aviso, Campo, Carregamento, Titulo, Vazio } from "../componentes/basicos";
import { formatarMes, formatarReais, reaisParaCentavos } from "../formatacao";

const ROTULO_DA_SITUACAO = { quitado: "Quitado", atrasado: "Atrasado", em_dia: "Em dia" } as const;

function descreverSituacao({ pagas, atrasadas, faltaReceberCentavos, situacao }: SituacaoDoRecebivel): string {
  if (situacao === "quitado") return "Tudo recebido";
  const atraso = atrasadas > 0 ? ` · ${atrasadas} ${atrasadas === 1 ? "atrasada" : "atrasadas"}` : "";
  return `${pagas} ${pagas === 1 ? "recebida" : "recebidas"}${atraso} · falta ${formatarReais(faltaReceberCentavos)}`;
}

export function Receber({ mesAtual }: { mesAtual: string }) {
  const { dados, carregando, erro, recarregar } = usarDados(async () => ({
    recebiveis: await api.listarRecebiveis(),
    pagamentos: await api.listarPagamentos(),
  }));
  const [problema, setProblema] = useState<string>();

  const colunas: Array<ColunaDefinida<RecebivelComParcelas>> = [
    { id: "pessoa", titulo: "Pessoa", valor: (r) => r.pessoa },
    { id: "descricao", titulo: "Descrição", valor: (r) => r.descricao },
    { id: "parcela", titulo: "Valor da parcela", valor: (r) => r.valorParcelaCentavos, texto: (r) => formatarReais(r.valorParcelaCentavos) },
    { id: "falta", titulo: "Falta receber", valor: (r) => r.situacaoGeral.faltaReceberCentavos, texto: (r) => formatarReais(r.situacaoGeral.faltaReceberCentavos) },
    { id: "termina", titulo: "Termina em", valor: (r) => r.ultimoMes, texto: (r) => formatarMes(r.ultimoMes) },
    { id: "situacao", titulo: "Situação", valor: (r) => r.situacaoGeral.situacao, texto: (r) => ROTULO_DA_SITUACAO[r.situacaoGeral.situacao] },
  ];
  const ids = colunas.map((c) => c.id);
  const visoes = usarVisoes("receber.lista", ids, ids);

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
            {dados.recebiveis.length > 0 && (
              <p className="ajuda">Falta receber {formatarReais(dados.recebiveis.reduce((total, r) => total + r.situacaoGeral.faltaReceberCentavos, 0))} no total.</p>
            )}
            {dados.recebiveis.length > 0 && <BarraDeVisoes visoes={visoes} colunas={colunas} placeholderDoFiltro="Filtrar recebimentos" />}
            {filtrarEOrdenar(dados.recebiveis, colunas, visoes.visao).map((r) => (
              <section className="cartao" key={r.id}>
                <header>
                  <div>
                    <strong>{r.pessoa}</strong> · {r.descricao}
                    <small>{r.totalParcelas}x de {formatarReais(r.valorParcelaCentavos)} · termina em {formatarMes(r.ultimoMes)}</small>
                    <small>{descreverSituacao(r.situacaoGeral)}</small>
                  </div>
                  <span className={`chip situacao ${r.situacaoGeral.situacao === "quitado" ? "pago" : r.situacaoGeral.situacao === "atrasado" ? "atrasado" : ""}`}>
                    {ROTULO_DA_SITUACAO[r.situacaoGeral.situacao]}
                  </span>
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
