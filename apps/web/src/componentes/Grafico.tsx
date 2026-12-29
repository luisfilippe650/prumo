import type { ResumoMes } from "@financas/core";
import { formatarMes, formatarReais } from "../formatacao";

const LARGURA = 720;
const ALTURA = 260;
const MARGEM = { topo: 16, direita: 16, base: 32, esquerda: 16 };

/** Linha do acumulado mês a mês, com a linha do zero para mostrar quando fica negativo. */
export function GraficoDoAcumulado({ meses }: { meses: ResumoMes[] }) {
  const valores = meses.map((m) => m.acumulado);
  const minimo = Math.min(0, ...valores);
  const maximo = Math.max(0, ...valores);
  const intervalo = maximo - minimo || 1;

  const larguraUtil = LARGURA - MARGEM.esquerda - MARGEM.direita;
  const alturaUtil = ALTURA - MARGEM.topo - MARGEM.base;
  const x = (indice: number) => MARGEM.esquerda + (meses.length === 1 ? larguraUtil / 2 : (indice / (meses.length - 1)) * larguraUtil);
  const y = (valor: number) => MARGEM.topo + ((maximo - valor) / intervalo) * alturaUtil;

  const pontos = meses.map((m, i) => `${x(i)},${y(m.acumulado)}`).join(" ");

  return (
    <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} className="grafico" role="img" aria-label="Acumulado mês a mês">
      <line x1={MARGEM.esquerda} x2={LARGURA - MARGEM.direita} y1={y(0)} y2={y(0)} className="grafico-zero" />
      <polyline points={pontos} className="grafico-linha" />
      {meses.map((m, i) => (
        <g key={m.mes}>
          <circle cx={x(i)} cy={y(m.acumulado)} r={4} className={m.acumulado < 0 ? "grafico-ponto negativo" : "grafico-ponto"}>
            <title>{`${formatarMes(m.mes)}: ${formatarReais(m.acumulado)}`}</title>
          </circle>
          <text x={x(i)} y={ALTURA - 10} textAnchor="middle" className="grafico-rotulo">
            {formatarMes(m.mes).slice(0, 3)}
          </text>
        </g>
      ))}
    </svg>
  );
}
