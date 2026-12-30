import { useState } from "react";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { Aviso, Carregamento, Titulo } from "../componentes/basicos";
import { CartoesDoMes } from "../componentes/CartoesDoMes";
import { OrcamentosDoMes } from "../componentes/OrcamentosDoMes";
import { NavegacaoDeMes } from "../componentes/NavegacaoDeMes";
import { livrePorDia, diasRestantesNoMes } from "@financas/core";
import { formatarReais } from "../formatacao";
import { t } from "../i18n";

export function Resumo({ mesAtual }: { mesAtual: string }) {
  const [mes, setMes] = useState(mesAtual);
  const { dados: resumo, carregando, erro } = usarDados(() => api.resumoDoMes(mes), [mes]);

  return (
    <>
      <Titulo acao={<><NavegacaoDeMes mes={mes} aoMudar={setMes} /><BotaoDePdf mes={mes} /></>}>{t("Resumo do mês")}</Titulo>
      <Carregamento carregando={carregando} erro={erro}>
        {resumo && (
          <>
            <div className="destaque">
              <span>{t("Sobra do mês")}</span>
              <strong className={resumo.sobra < 0 ? "negativo" : "positivo"}>{formatarReais(resumo.sobra)}</strong>
              <small>{t("Acumulado até aqui: {valor}", { valor: formatarReais(resumo.acumulado) })}</small>
              {mes === mesAtual && <PorDia sobra={resumo.sobra} />}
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
            <OrcamentosDoMes mes={mes} />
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

/** No app desktop salva o resumo como PDF (A4); no navegador abre a impressão. */
function BotaoDePdf({ mes }: { mes: string }) {
  const [erro, setErro] = useState<string>();
  async function salvar() {
    setErro(undefined);
    try {
      if (window.financasApp) await window.financasApp.salvarPdf(mes);
      else window.print();
    } catch (e) {
      setErro((e as Error).message);
    }
  }
  return (
    <>
      <button className="secundario" onClick={() => void salvar()}>{t("Salvar em PDF")}</button>
      {erro && <small role="alert" className="negativo">{erro}</small>}
    </>
  );
}

/** Quanto dá para gastar por dia até o fim do mês, só para o mês corrente. */
function PorDia({ sobra }: { sobra: number }) {
  const hoje = new Date();
  const dias = diasRestantesNoMes(hoje);
  return (
    <small className="por-dia">
      {sobra > 0
        ? t("Dá para gastar {valor} por dia nos {n} dias que faltam", { valor: formatarReais(livrePorDia(sobra, hoje)), n: dias })
        : t("Não sobra nada para os dias que faltam neste mês")}
    </small>
  );
}
