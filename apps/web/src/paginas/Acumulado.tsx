import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { Carregamento, Titulo } from "../componentes/basicos";
import { GraficoDoAcumulado } from "../componentes/Grafico";
import { formatarMes, formatarReais } from "../formatacao";

const MESES_NO_GRAFICO = 12;

export function Acumulado() {
  const { dados: meses, carregando, erro } = usarDados(() => api.projecao(MESES_NO_GRAFICO));
  return (
    <>
      <Titulo>Acumulado nos próximos {MESES_NO_GRAFICO} meses</Titulo>
      <Carregamento carregando={carregando} erro={erro}>
        {meses && (
          <>
            <div className="grupo grupo-grafico"><GraficoDoAcumulado meses={meses} /></div>
            <div className="grupo"><table>
              <thead><tr><th>Mês</th><th>Sobra</th><th>Acumulado</th></tr></thead>
              <tbody>
                {meses.map((m) => (
                  <tr key={m.mes}>
                    <td>{formatarMes(m.mes)}</td>
                    <td className={m.sobra < 0 ? "negativo" : undefined}>{formatarReais(m.sobra)}</td>
                    <td className={m.acumulado < 0 ? "negativo" : undefined}>{formatarReais(m.acumulado)}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          </>
        )}
      </Carregamento>
    </>
  );
}
