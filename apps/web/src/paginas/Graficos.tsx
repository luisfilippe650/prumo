import { useEffect, useState, type ReactNode } from "react";
import type { ResumoMes } from "@financas/core";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { Carregamento, Titulo, Vazio } from "../componentes/basicos";
import { DetalheDoMes } from "../componentes/DetalheDoMes";
import { BarrasHorizontais, GraficoDeBarras, GraficoDeLinha, GraficoDoAcumulado } from "../componentes/Grafico";
import { NavegacaoDeMes } from "../componentes/NavegacaoDeMes";
import { formatarMes, formatarReais } from "../formatacao";
import { t } from "../i18n";

const MESES_BUSCADOS = 24;
const MESES_PADRAO = 12;
const CHAVE_DA_PREFERENCIA = "graficos";

/** Tudo o que pode aparecer na página. O que já vinha antes é o padrão; o resto a pessoa liga se quiser. */
const CATALOGO = [
  { id: "acumulado", nome: "Acumulado mês a mês", padrao: true },
  { id: "faturas", nome: "Total das faturas por mês", padrao: true },
  { id: "categorias", nome: "Gastos por categoria", padrao: true },
  { id: "tabela", nome: "Mês a mês", padrao: true },
  { id: "gastos", nome: "Gastos por mês (faturas e fixos)", padrao: false },
  { id: "renda_gasta", nome: "Parte da renda gasta por mês", padrao: false },
  { id: "cartoes", nome: "Faturas por cartão", padrao: false },
  { id: "personalizado", nome: "Gráfico personalizado", padrao: false },
] as const;

type IdDoGrafico = (typeof CATALOGO)[number]["id"];

const METRICAS = {
  faturas: { nome: "Faturas", valorDe: (m: ResumoMes) => m.faturas, formatar: formatarReais },
  gastos: { nome: "Gastos (faturas e fixos)", valorDe: (m: ResumoMes) => m.faturas + m.gastosFixos, formatar: formatarReais },
  rendas: { nome: "Rendas", valorDe: (m: ResumoMes) => m.rendas, formatar: formatarReais },
  recebiveis: { nome: "A receber de outras pessoas", valorDe: (m: ResumoMes) => m.recebiveis, formatar: formatarReais },
  renda_gasta: { nome: "Parte da renda gasta", valorDe: rendaGasta, formatar: (v: number) => `${v}%` },
  sobra: { nome: "Sobra do mês", valorDe: (m: ResumoMes) => m.sobra, formatar: formatarReais },
  acumulado: { nome: "Acumulado", valorDe: (m: ResumoMes) => m.acumulado, formatar: formatarReais },
} as const;

const ESTILOS = [
  ["barras", "Barras"],
  ["linha", "Linha"],
  ["area", "Área"],
] as const;
type Estilo = (typeof ESTILOS)[number][0];

type Metrica = keyof typeof METRICAS;
const PERIODOS = [6, 12, 24];

interface Escolha {
  visiveis: IdDoGrafico[];
  personalizado: { metrica: Metrica; meses: number; estilo: Estilo };
}

const ESCOLHA_PADRAO: Escolha = {
  visiveis: CATALOGO.filter((g) => g.padrao).map((g) => g.id),
  personalizado: { metrica: "gastos", meses: MESES_PADRAO, estilo: "barras" },
};

function rendaGasta(m: ResumoMes): number {
  return m.rendas > 0 ? Math.round(((m.faturas + m.gastosFixos) / m.rendas) * 100) : 0;
}

export function Graficos({ mesAtual }: { mesAtual: string }) {
  const { dados: todosOsMeses, carregando, erro } = usarDados(() => api.projecao(MESES_BUSCADOS));
  const [escolha, setEscolha] = useState<Escolha>(ESCOLHA_PADRAO);
  const [escolhendo, setEscolhendo] = useState(false);
  const [selecao, setSelecao] = useState<{ grafico: string; mes: string }>();
  const [mesDasCategorias, setMesDasCategorias] = useState(mesAtual);
  const [mesDosCartoes, setMesDosCartoes] = useState(mesAtual);
  const gastos = usarDados(() => api.gastosPorCategoria(mesDasCategorias), [mesDasCategorias]);
  const faturas = usarDados(() => api.faturasPorConta(mesDosCartoes), [mesDosCartoes]);

  useEffect(() => {
    void api
      .obterPreferencia<Partial<Escolha>>(CHAVE_DA_PREFERENCIA)
      .then((guardado) => guardado && setEscolha({ ...ESCOLHA_PADRAO, ...guardado, personalizado: { ...ESCOLHA_PADRAO.personalizado, ...guardado.personalizado } }))
      .catch(() => undefined);
  }, []);

  function mudar(mudancas: Partial<Escolha>) {
    const nova = { ...escolha, ...mudancas };
    setEscolha(nova);
    void api.salvarPreferencia(CHAVE_DA_PREFERENCIA, nova).catch(() => undefined);
  }

  const alternar = (id: IdDoGrafico) =>
    mudar({ visiveis: escolha.visiveis.includes(id) ? escolha.visiveis.filter((v) => v !== id) : [...escolha.visiveis, id] });

  const meses = (todosOsMeses ?? []).slice(0, MESES_PADRAO);
  const selecionarEm = (grafico: string) => ({
    selecionado: selecao?.grafico === grafico ? selecao.mes : undefined,
    aoSelecionar: (mes: string) => setSelecao(selecao?.grafico === grafico && selecao.mes === mes ? undefined : { grafico, mes }),
  });
  const detalheDe = (grafico: string, lista: ResumoMes[]) => {
    const resumo = selecao?.grafico === grafico ? lista.find((m) => m.mes === selecao.mes) : undefined;
    return resumo && <DetalheDoMes resumo={resumo} aoFechar={() => setSelecao(undefined)} />;
  };
  const porMes = (id: IdDoGrafico, titulo: string, valorDe: (m: ResumoMes) => number, formatar = formatarReais): ReactNode => (
    <>
      <h2>{t(titulo)}</h2>
      <div className="grupo grupo-grafico">
        <GraficoDeBarras meses={meses} valorDe={valorDe} formatar={formatar} rotuloDoValor={t(titulo)} {...selecionarEm(id)} />
      </div>
      {detalheDe(id, meses)}
    </>
  );

  const personalizado = escolha.personalizado;
  const mesesDoPersonalizado = (todosOsMeses ?? []).slice(0, personalizado.meses);
  const metrica = METRICAS[personalizado.metrica];

  const blocos: Record<IdDoGrafico, () => ReactNode> = {
    acumulado: () => (
      <>
        <h2 className="sem-margem-no-topo">{t("Acumulado nos próximos {n} meses", { n: MESES_PADRAO })}</h2>
        <div className="grupo grupo-grafico"><GraficoDoAcumulado meses={meses} {...selecionarEm("acumulado")} /></div>
        {detalheDe("acumulado", meses)}
      </>
    ),
    faturas: () => porMes("faturas", "Total das faturas por mês", (m) => m.faturas),
    gastos: () => porMes("gastos", "Gastos por mês (faturas e fixos)", (m) => m.faturas + m.gastosFixos),
    renda_gasta: () => porMes("renda_gasta", "Parte da renda gasta por mês", rendaGasta, (v) => `${v}%`),
    categorias: () => (
      <>
        <div className="cabecalho-de-secao">
          <h2>{t("Gastos por categoria")}</h2>
          <NavegacaoDeMes mes={mesDasCategorias} aoMudar={setMesDasCategorias} />
        </div>
        <div className="grupo grupo-barras">
          <Carregamento carregando={gastos.carregando} erro={gastos.erro}>
            {gastos.dados?.length ? (
              <BarrasHorizontais
                itens={gastos.dados}
                detalhe={(c) => t("{pct}% dos gastos do mês", { pct: Math.round((c.valorCentavos / gastos.dados!.reduce((soma, g) => soma + g.valorCentavos, 0)) * 100) })}
              />
            ) : (
              <Vazio>{t("Nenhum gasto em {mes}.", { mes: formatarMes(mesDasCategorias) })}</Vazio>
            )}
          </Carregamento>
        </div>
      </>
    ),
    cartoes: () => (
      <>
        <div className="cabecalho-de-secao">
          <h2>{t("Faturas por cartão")}</h2>
          <NavegacaoDeMes mes={mesDosCartoes} aoMudar={setMesDosCartoes} />
        </div>
        <div className="grupo grupo-barras">
          <Carregamento carregando={faturas.carregando} erro={faturas.erro}>
            {faturas.dados?.some((f) => f.faturaCentavos > 0) ? (
              <BarrasHorizontais
                itens={faturas.dados.filter((f) => f.faturaCentavos > 0).map((f) => ({ categoriaId: f.contaId, nome: f.nome, valorCentavos: f.faturaCentavos }))}
                detalhe={(item) => {
                  const fatura = faturas.dados!.find((f) => f.contaId === item.categoriaId)!;
                  return t("{compras} compras, vence dia {dia}. Falta pagar {valor}.", { compras: fatura.quantidadeDeCompras, dia: fatura.diaVencimento, valor: formatarReais(fatura.pendenteCentavos) });
                }}
              />
            ) : (
              <Vazio>{t("Nenhuma fatura em {mes}.", { mes: formatarMes(mesDosCartoes) })}</Vazio>
            )}
          </Carregamento>
        </div>
      </>
    ),
    personalizado: () => (
      <>
        <div className="cabecalho-de-secao">
          <h2>{t("Gráfico personalizado")}</h2>
          <div className="barra-de-visoes">
            <select aria-label={t("O que mostrar")} value={personalizado.metrica} onChange={(e) => mudar({ personalizado: { ...personalizado, metrica: e.target.value as Metrica } })}>
              {(Object.keys(METRICAS) as Metrica[]).map((id) => <option key={id} value={id}>{t(METRICAS[id].nome)}</option>)}
            </select>
            <select aria-label={t("Estilo")} value={personalizado.estilo} onChange={(e) => mudar({ personalizado: { ...personalizado, estilo: e.target.value as Estilo } })}>
              {ESTILOS.map(([id, nome]) => <option key={id} value={id}>{t(nome)}</option>)}
            </select>
            <select aria-label={t("Período")} value={personalizado.meses} onChange={(e) => mudar({ personalizado: { ...personalizado, meses: Number(e.target.value) } })}>
              {PERIODOS.map((n) => <option key={n} value={n}>{t("{n} meses", { n })}</option>)}
            </select>
          </div>
        </div>
        <div className="grupo grupo-grafico">
          {personalizado.estilo === "barras" ? (
            <GraficoDeBarras meses={mesesDoPersonalizado} valorDe={(m) => Math.max(0, metrica.valorDe(m))} formatar={metrica.formatar} rotuloDoValor={t(metrica.nome)} {...selecionarEm("personalizado")} />
          ) : (
            <GraficoDeLinha meses={mesesDoPersonalizado} valorDe={metrica.valorDe} formatar={metrica.formatar} area={personalizado.estilo === "area"} rotuloDoValor={t(metrica.nome)} {...selecionarEm("personalizado")} />
          )}
        </div>
        {detalheDe("personalizado", mesesDoPersonalizado)}
      </>
    ),
    tabela: () => (
      <>
        <h2>{t("Mês a mês")}</h2>
        <div className="grupo">
          <table>
            <thead><tr><th>{t("Mês")}</th><th>{t("Faturas")}</th><th>{t("Sobra")}</th><th>{t("Acumulado")}</th></tr></thead>
            <tbody>
              {meses.map((m) => (
                <tr key={m.mes}>
                  <td>{formatarMes(m.mes)}</td>
                  <td>{formatarReais(m.faturas)}</td>
                  <td className={m.sobra < 0 ? "negativo" : undefined}>{formatarReais(m.sobra)}</td>
                  <td className={m.acumulado < 0 ? "negativo" : undefined}>{formatarReais(m.acumulado)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    ),
  };

  return (
    <>
      <Titulo acao={<button className="secundario" aria-expanded={escolhendo} onClick={() => setEscolhendo(!escolhendo)}>{t("Escolher gráficos")}</button>}>{t("Gráficos")}</Titulo>
      {escolhendo && (
        <section className="grupo seletor-de-graficos" aria-label={t("Escolher gráficos")}>
          {CATALOGO.map((g) => (
            <label key={g.id} className="opcao">
              <input type="checkbox" checked={escolha.visiveis.includes(g.id)} onChange={() => alternar(g.id)} />
              <span>{t(g.nome)}</span>
            </label>
          ))}
        </section>
      )}
      <p className="ajuda">{t("Clique numa barra ou ponto para ver os detalhes do mês.")}</p>
      <Carregamento carregando={carregando} erro={erro}>
        {todosOsMeses && (
          escolha.visiveis.length > 0
            ? CATALOGO.filter((g) => escolha.visiveis.includes(g.id)).map((g) => <div key={g.id}>{blocos[g.id]()}</div>)
            : <Vazio>{t("Nenhum gráfico escolhido. Use “Escolher gráficos” para ligar os que quiser.")}</Vazio>
        )}
      </Carregamento>
    </>
  );
}
