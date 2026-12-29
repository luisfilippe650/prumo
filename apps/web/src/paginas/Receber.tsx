import type { RecebivelComParcelas, SituacaoDoRecebivel } from "@financas/core";
import { useState, type FormEvent } from "react";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { usarVisoes } from "../api/usar-visoes";
import { BarraDeVisoes } from "../componentes/BarraDeVisoes";
import { filtrarEOrdenar, type ColunaDefinida } from "../visoes";
import { Aviso, Campo, Carregamento, Titulo, Vazio } from "../componentes/basicos";
import { formatarMes, formatarReais, reaisParaCentavos } from "../formatacao";
import { t } from "../i18n";

const ROTULO_DA_SITUACAO = { quitado: "Quitado", atrasado: "Atrasado", em_dia: "Em dia" } as const;
const rotuloDaSituacao = (situacao: keyof typeof ROTULO_DA_SITUACAO) => t(ROTULO_DA_SITUACAO[situacao]);

function descreverSituacao({ pagas, atrasadas, faltaReceberCentavos, situacao }: SituacaoDoRecebivel): string {
  if (situacao === "quitado") return t("Tudo recebido");
  const atraso = atrasadas > 0 ? ` · ${t(atrasadas === 1 ? "{n} atrasada" : "{n} atrasadas", { n: atrasadas })}` : "";
  return `${t(pagas === 1 ? "{n} recebida" : "{n} recebidas", { n: pagas })}${atraso} · ${t("falta {valor}", { valor: formatarReais(faltaReceberCentavos) })}`;
}

export function Receber({ mesAtual }: { mesAtual: string }) {
  const { dados, carregando, erro, recarregar } = usarDados(async () => ({
    recebiveis: await api.listarRecebiveis(),
    pagamentos: await api.listarPagamentos(),
  }));
  const [problema, setProblema] = useState<string>();

  const colunas: Array<ColunaDefinida<RecebivelComParcelas>> = [
    { id: "pessoa", titulo: t("Pessoa"), valor: (r) => r.pessoa },
    { id: "descricao", titulo: t("Descrição"), valor: (r) => r.descricao },
    { id: "parcela", titulo: t("Valor da parcela"), valor: (r) => r.valorParcelaCentavos, texto: (r) => formatarReais(r.valorParcelaCentavos) },
    { id: "falta", titulo: t("Falta receber"), valor: (r) => r.situacaoGeral.faltaReceberCentavos, texto: (r) => formatarReais(r.situacaoGeral.faltaReceberCentavos) },
    { id: "termina", titulo: t("Termina em"), valor: (r) => r.ultimoMes, texto: (r) => formatarMes(r.ultimoMes) },
    { id: "situacao", titulo: t("Situação"), valor: (r) => r.situacaoGeral.situacao, texto: (r) => rotuloDaSituacao(r.situacaoGeral.situacao) },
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
    if (valor === null) return setProblema(t("Digite o valor da parcela, por exemplo 150,00"));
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
      <Titulo>{t("A receber")}</Titulo>
      {problema && <Aviso>{problema}</Aviso>}
      <Carregamento carregando={carregando} erro={erro}>
        {dados && (
          <>
            {dados.recebiveis.length === 0 && <Vazio>{t("Ninguém te deve nada por enquanto.")}</Vazio>}
            {dados.recebiveis.length > 0 && (
              <p className="ajuda">{t("Falta receber {valor} no total.", { valor: formatarReais(dados.recebiveis.reduce((total, r) => total + r.situacaoGeral.faltaReceberCentavos, 0)) })}</p>
            )}
            {dados.recebiveis.length > 0 && <BarraDeVisoes visoes={visoes} colunas={colunas} placeholderDoFiltro={t("Filtrar recebimentos")} />}
            {filtrarEOrdenar(dados.recebiveis, colunas, visoes.visao).map((r) => (
              <section className="cartao" key={r.id}>
                <header>
                  <div>
                    <strong>{r.pessoa}</strong> · {r.descricao}
                    <small>{t("{total}x de {valor} · termina em {mes}", { total: r.totalParcelas, valor: formatarReais(r.valorParcelaCentavos), mes: formatarMes(r.ultimoMes) })}</small>
                    <small>{descreverSituacao(r.situacaoGeral)}</small>
                  </div>
                  <span className={`chip situacao ${r.situacaoGeral.situacao === "quitado" ? "pago" : r.situacaoGeral.situacao === "atrasado" ? "atrasado" : ""}`}>
                    {rotuloDaSituacao(r.situacaoGeral.situacao)}
                  </span>
                  <button className="link-perigo" onClick={() => confirm(t("Apagar o valor a receber de {nome}?", { nome: r.pessoa })) && executar(() => api.removerRecebivel(r.id))}>{t("Apagar")}</button>
                </header>
                <div className="parcelas">
                  {r.parcelas.map((p) => {
                    const pagamento = dados.pagamentos.find((x) => x.origem === "recebivel" && x.origemId === r.id && x.mes === p.mes);
                    const aoClicar = () =>
                      p.status === "pago" && pagamento
                        ? confirm(t("Desfazer esse recebimento?")) && executar(() => api.desfazerPagamento(pagamento.id))
                        : executar(() => api.registrarPagamento({ origem: "recebivel", origemId: r.id, mes: p.mes }));
                    return (
                      <button key={p.mes} className={`chip ${p.status}`} onClick={aoClicar} title={p.status === "pago" ? t("Recebido — clique para desfazer") : t("Clique para marcar como recebido")}>
                        {formatarMes(p.mes)} · {t(p.status)}{p.mes === mesAtual ? ` · ${t("este mês")}` : ""}
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}

            <h2>{t("Novo valor a receber")}</h2>
            <form className="formulario" onSubmit={cadastrar}>
              <Campo rotulo={t("Pessoa")}><input name="pessoa" required maxLength={120} /></Campo>
              <Campo rotulo={t("Descrição")}><input name="descricao" required maxLength={120} /></Campo>
              <Campo rotulo={t("Valor da parcela (R$)")}><input name="valor" inputMode="decimal" required /></Campo>
              <Campo rotulo={t("Nº de parcelas")}><input name="parcelas" type="number" min={1} max={120} defaultValue={1} required /></Campo>
              <Campo rotulo={t("Primeira parcela em")}><input name="primeiroMes" type="month" defaultValue={mesAtual} required /></Campo>
              <button className="primario" type="submit">{t("Cadastrar")}</button>
            </form>
          </>
        )}
      </Carregamento>
    </>
  );
}
