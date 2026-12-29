import { useState } from "react";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { Carregamento, Titulo, Vazio } from "../componentes/basicos";
import { BarrasHorizontais, GraficoDeBarras, GraficoDoAcumulado } from "../componentes/Grafico";
import { NavegacaoDeMes } from "../componentes/NavegacaoDeMes";
import { formatarMes, formatarReais } from "../formatacao";

const MESES_NOS_GRAFICOS = 12;

export function Graficos({ mesAtual }: { mesAtual: string }) {
  const { dados: meses, carregando, erro } = usarDados(() => api.projecao(MESES_NOS_GRAFICOS));
  const [mesDasCategorias, setMesDasCategorias] = useState(mesAtual);
  const gastos = usarDados(() => api.gastosPorCategoria(mesDasCategorias), [mesDasCategorias]);

  return (
    <>
      <Titulo>Gráficos</Titulo>
      <Carregamento carregando={carregando} erro={erro}>
        {meses && (
          <>
            <h2 className="sem-margem-no-topo">Acumulado nos próximos {MESES_NOS_GRAFICOS} meses</h2>
            <div className="grupo grupo-grafico"><GraficoDoAcumulado meses={meses} /></div>

            <h2>Total das faturas por mês</h2>
            <div className="grupo grupo-grafico">
              <GraficoDeBarras meses={meses} valorDe={(m) => m.faturas} rotuloDoValor="Total das faturas por mês" />
            </div>

            <div className="cabecalho-de-secao">
              <h2>Gastos por categoria</h2>
              <NavegacaoDeMes mes={mesDasCategorias} aoMudar={setMesDasCategorias} />
            </div>
            <div className="grupo grupo-barras">
              <Carregamento carregando={gastos.carregando} erro={gastos.erro}>
                {gastos.dados?.length ? (
                  <BarrasHorizontais itens={gastos.dados} />
                ) : (
                  <Vazio>Nenhum gasto em {formatarMes(mesDasCategorias)}.</Vazio>
                )}
              </Carregamento>
            </div>

            <h2>Mês a mês</h2>
            <div className="grupo">
              <table>
                <thead><tr><th>Mês</th><th>Faturas</th><th>Sobra</th><th>Acumulado</th></tr></thead>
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
        )}
      </Carregamento>
    </>
  );
}
