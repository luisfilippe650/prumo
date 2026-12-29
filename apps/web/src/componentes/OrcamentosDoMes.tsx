import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { formatarReais } from "../formatacao";
import { t } from "../i18n";

/** Quanto de cada limite por categoria já foi usado no mês. Some quando não há nenhum limite definido. */
export function OrcamentosDoMes({ mes }: { mes: string }) {
  const { dados: orcamentos } = usarDados(() => api.orcamentosDoMes(mes), [mes]);
  if (!orcamentos || orcamentos.length === 0) return null;

  return (
    <section aria-label={t("Orçamento por categoria")}>
      <h2>{t("Orçamento por categoria")}</h2>
      <ul className="grupo grupo-barras barras-horizontais orcamentos">
        {orcamentos.map((o) => (
          <li key={o.categoriaId}>
            <span className="barra-nome">{o.nome}</span>
            <span className="barra-trilho">
              <span className={`barra-preenchimento ${o.nivel}`} style={{ width: `${Math.min(100, o.percentual)}%` }} />
            </span>
            <span className="barra-valor">{o.percentual}%</span>
            <small className="barra-detalhe">
              {o.restanteCentavos >= 0
                ? t("{gasto} de {limite}. Restam {restante}.", { gasto: formatarReais(o.gastoCentavos), limite: formatarReais(o.limiteCentavos), restante: formatarReais(o.restanteCentavos) })
                : t("{gasto} de {limite}. Passou {excesso} do limite.", { gasto: formatarReais(o.gastoCentavos), limite: formatarReais(o.limiteCentavos), excesso: formatarReais(-o.restanteCentavos) })}
            </small>
          </li>
        ))}
      </ul>
    </section>
  );
}
