import { useState } from "react";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { Aviso, Carregamento, Titulo } from "../componentes/basicos";
import { CartoesDoMes } from "../componentes/CartoesDoMes";
import { NavegacaoDeMes } from "../componentes/NavegacaoDeMes";
import { formatarReais } from "../formatacao";

export function Resumo({ mesAtual }: { mesAtual: string }) {
  const [mes, setMes] = useState(mesAtual);
  const { dados: resumo, carregando, erro } = usarDados(() => api.resumoDoMes(mes), [mes]);

  return (
    <>
      <Titulo acao={<NavegacaoDeMes mes={mes} aoMudar={setMes} />}>Resumo do mês</Titulo>
      <Carregamento carregando={carregando} erro={erro}>
        {resumo && (
          <>
            <div className="destaque">
              <span>Sobra do mês</span>
              <strong className={resumo.sobra < 0 ? "negativo" : "positivo"}>{formatarReais(resumo.sobra)}</strong>
              <small>Acumulado até aqui: {formatarReais(resumo.acumulado)}</small>
            </div>
            {resumo.recebiveisAtrasados > 0 && (
              <Aviso tipo="atencao">
                {formatarReais(resumo.recebiveisAtrasados)} a receber está atrasado e não entra na sobra.
              </Aviso>
            )}
            <dl className="linhas">
              <Linha rotulo="Rendas" valor={resumo.rendas} />
              <Linha rotulo="A receber de outras pessoas" valor={resumo.recebiveis} />
              <Linha rotulo="Faturas das compras parceladas" valor={-resumo.faturas} />
              <Linha rotulo="Gastos fixos" valor={-resumo.gastosFixos} />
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
