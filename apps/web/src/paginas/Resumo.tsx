import { useState } from "react";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { Aviso, Carregamento, Titulo } from "../componentes/basicos";
import { CartoesDoMes } from "../componentes/CartoesDoMes";
import { NavegacaoDeMes } from "../componentes/NavegacaoDeMes";
import { formatarReais } from "../formatacao";
import { t } from "../i18n";

export function Resumo({ mesAtual }: { mesAtual: string }) {
  const [mes, setMes] = useState(mesAtual);
  const { dados: resumo, carregando, erro } = usarDados(() => api.resumoDoMes(mes), [mes]);

  return (
    <>
      <Titulo acao={<NavegacaoDeMes mes={mes} aoMudar={setMes} />}>{t("Resumo do mês")}</Titulo>
      <Carregamento carregando={carregando} erro={erro}>
        {resumo && (
          <>
            <div className="destaque">
              <span>{t("Sobra do mês")}</span>
              <strong className={resumo.sobra < 0 ? "negativo" : "positivo"}>{formatarReais(resumo.sobra)}</strong>
              <small>{t("Acumulado até aqui: {valor}", { valor: formatarReais(resumo.acumulado) })}</small>
            </div>
            {resumo.recebiveisAtrasados > 0 && (
              <Aviso tipo="atencao">
                {t("{valor} a receber está atrasado e não entra na sobra.", { valor: formatarReais(resumo.recebiveisAtrasados) })}
              </Aviso>
            )}
            <dl className="linhas">
              <Linha rotulo={t("Rendas")} valor={resumo.rendas} />
              <Linha rotulo={t("A receber de outras pessoas")} valor={resumo.recebiveis} />
              <Linha rotulo={t("Faturas das compras parceladas")} valor={-resumo.faturas} />
              <Linha rotulo={t("Gastos fixos")} valor={-resumo.gastosFixos} />
            </dl>
            <CartoesDoMes mes={mes} />
          </>
        )}
      </Carregamento>
    </>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor: number }) {
  return (
    <div className="linha">
      <dt>{rotulo}</dt>
      <dd className={valor < 0 ? "negativo" : undefined}>{formatarReais(valor)}</dd>
    </div>
  );
}
