import { useState } from "react";
import type { NivelDeSaude } from "@financas/core";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { Carregamento, Titulo, Vazio } from "../componentes/basicos";
import { BarrasHorizontais } from "../componentes/Grafico";
import { Sugestoes } from "../componentes/Sugestoes";
import { NavegacaoDeMes } from "../componentes/NavegacaoDeMes";
import { formatarMes, formatarReais } from "../formatacao";
import { t } from "../i18n";

const classeDoNivel: Record<NivelDeSaude, string | undefined> = { saudavel: "positivo", atencao: undefined, critico: "negativo" };

function descricaoDoNivel(nivel: NivelDeSaude): string {
  if (nivel === "saudavel") return t("Mês saudável: sobra espaço na renda.");
  if (nivel === "atencao") return t("Atenção: a renda está ficando apertada.");
  return t("Crítico: os gastos chegaram perto da renda ou passaram dela.");
}

/** Indicadores do mês, o que fez ele pesar e as parcelas que vão liberar renda. */
export function Saude({ mesAtual }: { mesAtual: string }) {
  const [mes, setMes] = useState(mesAtual);
  const saude = usarDados(() => api.saude(mes), [mes]);
  const agravantes = usarDados(() => api.agravantes(mes), [mes]);
  const s = saude.dados;
  const a = agravantes.dados;
  const comoItens = (lista: Array<{ nome: string; diferencaCentavos: number }>) =>
    lista.map((item, i) => ({ categoriaId: i, nome: item.nome, valorCentavos: item.diferencaCentavos }));

  return (
    <>
      <Titulo acao={<NavegacaoDeMes mes={mes} aoMudar={setMes} />}>{t("Saúde financeira")}</Titulo>
      <Carregamento carregando={saude.carregando} erro={saude.erro}>
        {s && (
          <>
            <div className="destaque">
              <span>{t("Renda comprometida")}</span>
              <strong className={classeDoNivel[s.nivel]}>{s.comprometidoPercentual === null ? "—" : `${s.comprometidoPercentual}%`}</strong>
              <small>{s.comprometidoPercentual === null ? t("Cadastre uma renda para ver este indicador.") : descricaoDoNivel(s.nivel)}</small>
            </div>
            <Sugestoes mes={mes} />
            <dl className="linhas">
              <Linha rotulo={t("Renda do mês")} valor={formatarReais(s.rendaCentavos)} />
              <Linha rotulo={t("Gastos do mês (faturas e fixos)")} valor={formatarReais(s.gastosCentavos)} />
              <Linha rotulo={t("Parte da renda que sobra")} valor={s.taxaDePoupancaPercentual === null ? "—" : `${s.taxaDePoupancaPercentual}%`} negativo={(s.taxaDePoupancaPercentual ?? 0) < 0} />
              <Linha rotulo={t("Parcelas na renda")} valor={s.parcelasPercentual === null ? "—" : `${s.parcelasPercentual}%`} />
              <Linha rotulo={t("Meses que o acumulado cobre")} valor={s.mesesDeFolga === null ? "—" : String(s.mesesDeFolga)} negativo={(s.mesesDeFolga ?? 0) < 0} />
            </dl>

            <h2>{t("Gastos nos últimos meses")}</h2>
            <div className="grupo grupo-barras">
              <BarrasHorizontais itens={s.tendencia.map((m, i) => ({ categoriaId: i, nome: formatarMes(m.mes), valorCentavos: Math.max(0, m.gastosCentavos) }))} />
            </div>

            {s.parcelasQueTerminamLogo.length > 0 && (
              <>
                <h2>{t("Parcelas que terminam logo")}</h2>
                <ul className="lista">
                  {s.parcelasQueTerminamLogo.map((p) => (
                    <li key={`${p.descricao}-${p.ultimoMes}`}>
                      <span>{p.descricao}</span>
                      <span>{t("{valor} livres depois de {mes}", { valor: formatarReais(p.valorParcelaCentavos), mes: formatarMes(p.ultimoMes) })}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </Carregamento>

      <h2>{t("O que mais pesou")}</h2>
      <Carregamento carregando={agravantes.carregando} erro={agravantes.erro}>
        {a && (
          <>
            <p className="ajuda">
              {a.diferencaCentavos > 0
                ? t("{mes} gastou {valor} a mais que a média dos 3 meses anteriores ({media}).", { mes: formatarMes(a.mes), valor: formatarReais(a.diferencaCentavos), media: formatarReais(a.mediaCentavos) })
                : t("{mes} está dentro do costume: média dos 3 meses anteriores de {media}.", { mes: formatarMes(a.mes), media: formatarReais(a.mediaCentavos) })}
            </p>
            {a.categorias.length > 0 && (
              <>
                <h3>{t("Categorias acima da média")}</h3>
                <div className="grupo grupo-barras"><BarrasHorizontais itens={comoItens(a.categorias)} /></div>
              </>
            )}
            {a.cartoes.length > 0 && (
              <>
                <h3>{t("Cartões acima da média")}</h3>
                <div className="grupo grupo-barras"><BarrasHorizontais itens={comoItens(a.cartoes)} /></div>
              </>
            )}
            {a.novidades.length > 0 && (
              <>
                <h3>{t("Começaram neste mês")}</h3>
                <ul className="lista">
                  {a.novidades.map((n) => <li key={n.descricao}><span>{n.descricao}</span><span>{formatarReais(n.valorCentavos)}</span></li>)}
                </ul>
              </>
            )}
            {a.maioresParcelas.length > 0 ? (
              <>
                <h3>{t("Maiores parcelas do mês")}</h3>
                <ul className="lista">
                  {a.maioresParcelas.map((p) => <li key={`${p.descricao}-${p.conta}`}><span>{p.descricao} <small>{p.conta}</small></span><span>{formatarReais(p.valorCentavos)}</span></li>)}
                </ul>
              </>
            ) : (
              <Vazio>{t("Nenhuma parcela em {mes}.", { mes: formatarMes(a.mes) })}</Vazio>
            )}
          </>
        )}
      </Carregamento>
    </>
  );
}

function Linha({ rotulo, valor, negativo }: { rotulo: string; valor: string; negativo?: boolean }) {
  return (
    <div className="linha">
      <dt>{rotulo}</dt>
      <dd className={negativo ? "negativo" : undefined}>{valor}</dd>
    </div>
  );
}
