import type { ResumoMes } from "@financas/core";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { formatarMes, formatarReais } from "../formatacao";
import { t } from "../i18n";
import { BarrasHorizontais } from "./Grafico";

/** O que há por trás de uma barra ou ponto: a composição do mês e o peso de cada categoria. */
export function DetalheDoMes({ resumo, aoFechar }: { resumo: ResumoMes; aoFechar: () => void }) {
  const { dados: categorias } = usarDados(() => api.gastosPorCategoria(resumo.mes), [resumo.mes]);
  const gastos = resumo.faturas + resumo.gastosFixos;
  const totalDasCategorias = (categorias ?? []).reduce((soma, c) => soma + c.valorCentavos, 0);

  return (
    <section className="grupo detalhe-do-mes" aria-label={t("Detalhes de {mes}", { mes: formatarMes(resumo.mes) })}>
      <header>
        <strong>{t("Detalhes de {mes}", { mes: formatarMes(resumo.mes) })}</strong>
        <button className="secundario" onClick={aoFechar}>{t("Fechar")}</button>
      </header>
      <dl className="linhas">
        <Linha rotulo={t("Rendas")} valor={formatarReais(resumo.rendas)} />
        <Linha rotulo={t("A receber de outras pessoas")} valor={formatarReais(resumo.recebiveis)} />
        <Linha rotulo={t("Faturas das compras parceladas")} valor={formatarReais(resumo.faturas)} />
        <Linha rotulo={t("Gastos fixos")} valor={formatarReais(resumo.gastosFixos)} />
        {resumo.rendas > 0 && <Linha rotulo={t("Parte da renda gasta")} valor={`${Math.round((gastos / resumo.rendas) * 100)}%`} />}
        <Linha rotulo={t("Sobra do mês")} valor={formatarReais(resumo.sobra)} negativo={resumo.sobra < 0} />
        <Linha rotulo={t("Acumulado")} valor={formatarReais(resumo.acumulado)} negativo={resumo.acumulado < 0} />
      </dl>
      {categorias && categorias.length > 0 && (
        <div className="grupo-barras">
          <BarrasHorizontais
            itens={categorias}
            detalhe={(c) => t("{pct}% dos gastos do mês", { pct: totalDasCategorias > 0 ? Math.round((c.valorCentavos / totalDasCategorias) * 100) : 0 })}
          />
        </div>
      )}
    </section>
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
