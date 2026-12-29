import { CATEGORIAS_SUGERIDAS, dataDeHoje } from "@financas/core";
import { useState, type FormEvent } from "react";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { Aviso, Campo, Carregamento, Titulo } from "../componentes/basicos";
import { baixar, montarExportacao, type TipoDeExportacao } from "../exportacao";
import { formatarMes, formatarReais, reaisParaCentavos } from "../formatacao";
import { t } from "../i18n";

const EXPORTACOES: Array<[TipoDeExportacao, string]> = [
  ["compras", "Compras (CSV)"],
  ["a-receber", "A receber (CSV)"],
  ["projecao", "Projeção de 12 meses (CSV)"],
];

export function Cadastros({ mesAtual }: { mesAtual: string }) {
  const { dados, carregando, erro, recarregar } = usarDados(async () => ({
    contas: await api.listarContas(),
    categorias: await api.listarCategorias(),
    orcamentos: await api.listarOrcamentos(),
    lancamentos: await api.listarLancamentosFixos(),
    saldo: await api.obterSaldoInicial(),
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

  async function adicionarCategoriasSugeridas() {
    for (const nome of CATEGORIAS_SUGERIDAS) await api.criarCategoria({ nome: t(nome) });
  }

  /** Lê o formulário, converte o valor em dinheiro (se houver) e entrega os campos prontos. */
  function aoEnviar(campoDeValor: string | null, enviar: (campos: FormData, centavos: number) => Promise<unknown>) {
    return (evento: FormEvent<HTMLFormElement>) => {
      evento.preventDefault();
      const formulario = evento.currentTarget;
      const campos = new FormData(formulario);
      const centavos = campoDeValor ? reaisParaCentavos(String(campos.get(campoDeValor))) : 0;
      if (centavos === null) return setProblema(t("Digite o valor no formato 1.234,56"));
      void executar(async () => {
        await enviar(campos, centavos);
        formulario.reset();
      });
    };
  }

  return (
    <>
      <Titulo>{t("Cadastros")}</Titulo>
      {problema && <Aviso>{problema}</Aviso>}
      <Carregamento carregando={carregando} erro={erro}>
        {dados && (
          <>
            <h2>{t("Saldo inicial")}</h2>
            <p className="ajuda">{t("Quanto você tinha no começo do mês escolhido. O acumulado parte daqui.")}</p>
            {dados.saldo && <p>{t("Atual: {valor} em {mes}", { valor: formatarReais(dados.saldo.valorCentavos), mes: formatarMes(dados.saldo.mes) })}</p>}
            <form className="formulario" onSubmit={aoEnviar("valor", (c, centavos) => api.definirSaldoInicial({ mes: String(c.get("mes")), valorCentavos: centavos }))}>
              <Campo rotulo={t("Valor (R$)")}><input name="valor" inputMode="decimal" required /></Campo>
              <Campo rotulo={t("Mês")}><input name="mes" type="month" defaultValue={dados.saldo?.mes ?? mesAtual} required /></Campo>
              <button className="primario" type="submit">{t("Salvar")}</button>
            </form>

            <h2>{t("Contas e cartões")}</h2>
            <ul className="lista">
              {dados.contas.map((c) => (
                <li key={c.id}>
                  <span>{c.nome} <small>{t("vence dia {dia}", { dia: c.diaVencimento })}</small></span>
                  <button className="link-perigo" onClick={() => executar(() => api.removerConta(c.id))}>{t("Apagar")}</button>
                </li>
              ))}
            </ul>
            <form className="formulario" onSubmit={aoEnviar(null, (c) => api.criarConta({ nome: String(c.get("nome")), diaVencimento: Number(c.get("dia")) }))}>
              <Campo rotulo={t("Nome")}><input name="nome" required maxLength={120} /></Campo>
              <Campo rotulo={t("Dia do vencimento")}><input name="dia" type="number" min={1} max={31} required /></Campo>
              <button className="primario" type="submit">{t("Adicionar")}</button>
            </form>

            <h2>{t("Categorias")}</h2>
            {dados.categorias.length === 0 ? (
              <p className="ajuda">
                {t("Categorias mostram para onde vai o dinheiro.")}{" "}
                <button className="link-discreto" onClick={() => executar(() => adicionarCategoriasSugeridas())}>{t("Adicionar categorias sugeridas")}</button>
              </p>
            ) : (
              <ul className="lista">
                {dados.categorias.map((c) => (
                  <li key={c.id}>
                    <span>
                      {c.nome}
                      {dados.orcamentos[c.id] > 0 && <small>{t("Limite de {valor} por mês", { valor: formatarReais(dados.orcamentos[c.id]) })}</small>}
                    </span>
                    <LimiteDaCategoria limiteAtual={dados.orcamentos[c.id]} aoDefinir={(valor) => executar(() => api.definirOrcamento(c.id, valor))} />
                    <button className="link-perigo" onClick={() => executar(() => api.removerCategoria(c.id))}>{t("Apagar")}</button>
                  </li>
                ))}
              </ul>
            )}
            <form className="formulario" onSubmit={aoEnviar(null, (c) => api.criarCategoria({ nome: String(c.get("nome")) }))}>
              <Campo rotulo={t("Nome")}><input name="nome" required maxLength={120} /></Campo>
              <button className="primario" type="submit">{t("Adicionar")}</button>
            </form>

            <h2>{t("Rendas e gastos fixos")}</h2>
            <ul className="lista">
              {dados.lancamentos.map((l) => (
                <li key={l.id}>
                  <span>
                    {l.nome} <small>{l.tipo === "renda" ? t("renda") : `${t("gasto")}${l.categoriaId ? ` · ${dados.categorias.find((c) => c.id === l.categoriaId)?.nome ?? ""}` : ""}`} · {formatarReais(l.valorCentavos)} · {t("de {mes}", { mes: formatarMes(l.mesInicio) })}{l.mesFim ? ` ${t("até {mes}", { mes: formatarMes(l.mesFim) })}` : ""}</small>
                  </span>
                  <button className="link-perigo" onClick={() => executar(() => api.removerLancamentoFixo(l.id))}>{t("Apagar")}</button>
                </li>
              ))}
            </ul>
            <form
              className="formulario"
              onSubmit={aoEnviar("valor", (c, centavos) =>
                api.criarLancamentoFixo({
                  nome: String(c.get("nome")),
                  tipo: c.get("tipo") === "renda" ? "renda" : "gasto",
                  valorCentavos: centavos,
                  mesInicio: String(c.get("inicio")),
                  mesFim: c.get("fim") ? String(c.get("fim")) : null,
                  categoriaId: c.get("tipo") === "gasto" && c.get("categoria") ? Number(c.get("categoria")) : null,
                }),
              )}
            >
              <Campo rotulo={t("Nome")}><input name="nome" required maxLength={120} /></Campo>
              <Campo rotulo={t("Tipo")}><select name="tipo"><option value="renda">{t("Renda")}</option><option value="gasto">{t("Gasto")}</option></select></Campo>
              <Campo rotulo={t("Categoria (só gastos)")}>
                <select name="categoria">
                  <option value="">{t("Sem categoria")}</option>
                  {dados.categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
              </Campo>
              <Campo rotulo={t("Valor mensal (R$)")}><input name="valor" inputMode="decimal" required /></Campo>
              <Campo rotulo={t("Começa em")}><input name="inicio" type="month" defaultValue={mesAtual} required /></Campo>
              <Campo rotulo={t("Termina em (opcional)")}><input name="fim" type="month" /></Campo>
              <button className="primario" type="submit">{t("Adicionar")}</button>
            </form>

            <h2>{t("Exportar")}</h2>
            <p className="ajuda">{t("Planilhas CSV abrem no Excel e no LibreOffice. Para um PDF do mês, use “Salvar em PDF” no Resumo.")}</p>
            <div className="acoes-de-exportar">
              {EXPORTACOES.map(([tipo, rotulo]) => (
                <button key={tipo} className="secundario" onClick={() => executar(async () => baixar(await montarExportacao(tipo, dataDeHoje())))}>{t(rotulo)}</button>
              ))}
              <button className="secundario" onClick={() => window.print()}>{t("Imprimir ou salvar em PDF")}</button>
            </div>
          </>
        )}
      </Carregamento>
    </>
  );
}

/** Define ou tira o limite mensal de uma categoria. O valor é digitado em reais, do jeito do idioma. */
function LimiteDaCategoria({ limiteAtual, aoDefinir }: { limiteAtual: number | undefined; aoDefinir: (valorCentavos: number | null) => void }) {
  const [digitado, setDigitado] = useState("");
  const valor = reaisParaCentavos(digitado);
  return (
    <form
      className="limite-da-categoria"
      onSubmit={(evento) => {
        evento.preventDefault();
        if (valor !== null && valor > 0) {
          aoDefinir(valor);
          setDigitado("");
        }
      }}
    >
      <input value={digitado} onChange={(e) => setDigitado(e.target.value)} placeholder={t("Limite mensal")} aria-label={t("Limite mensal")} inputMode="decimal" />
      <button className="secundario" type="submit" disabled={valor === null || valor <= 0}>{t("Definir")}</button>
      {limiteAtual !== undefined && limiteAtual > 0 && <button className="link-discreto" type="button" onClick={() => aoDefinir(null)}>{t("Tirar limite")}</button>}
    </form>
  );
}
