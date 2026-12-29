import type { GastoDaCategoria, ResumoMes } from "@financas/core";
import { formatarMes, formatarReais } from "../formatacao";
import { t } from "../i18n";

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
    <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} className="grafico" role="img" aria-label={t("Acumulado mês a mês")}>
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

/** Uma barra por mês. O valor exato aparece ao passar o mouse e na tabela da página. */
export function GraficoDeBarras({ meses, valorDe, rotuloDoValor }: { meses: ResumoMes[]; valorDe: (m: ResumoMes) => number; rotuloDoValor: string }) {
  const maximo = Math.max(1, ...meses.map(valorDe));
  const larguraUtil = LARGURA - MARGEM.esquerda - MARGEM.direita;
  const alturaUtil = ALTURA - MARGEM.topo - MARGEM.base;
  const largura = larguraUtil / meses.length;
  const larguraDaBarra = largura * 0.58;

  return (
    <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} className="grafico" role="img" aria-label={rotuloDoValor}>
      <text x={MARGEM.esquerda} y={MARGEM.topo - 4} className="grafico-rotulo">{formatarReais(maximo)}</text>
      <line x1={MARGEM.esquerda} x2={LARGURA - MARGEM.direita} y1={ALTURA - MARGEM.base} y2={ALTURA - MARGEM.base} className="grafico-zero" />
      {meses.map((m, i) => {
        const altura = (valorDe(m) / maximo) * alturaUtil;
        const x = MARGEM.esquerda + i * largura + (largura - larguraDaBarra) / 2;
        return (
          <g key={m.mes}>
            <rect x={x} y={ALTURA - MARGEM.base - altura} width={larguraDaBarra} height={altura} rx={5} className="grafico-barra">
              <title>{`${formatarMes(m.mes)}: ${formatarReais(valorDe(m))}`}</title>
            </rect>
            <text x={x + larguraDaBarra / 2} y={ALTURA - 10} textAnchor="middle" className="grafico-rotulo">{formatarMes(m.mes).slice(0, 3)}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Uma linha por categoria, da maior para a menor. */
export function BarrasHorizontais({ itens }: { itens: GastoDaCategoria[] }) {
  const maior = Math.max(1, ...itens.map((i) => i.valorCentavos));
  return (
    <ul className="barras-horizontais">
      {itens.map((item) => (
        <li key={item.categoriaId ?? "sem-categoria"}>
          <span className="barra-nome">{item.nome}</span>
          <span className="barra-trilho">
            <span className={item.categoriaId === null ? "barra-preenchimento neutra" : "barra-preenchimento"} style={{ width: `${(item.valorCentavos / maior) * 100}%` }} />
          </span>
          <span className="barra-valor">{formatarReais(item.valorCentavos)}</span>
        </li>
      ))}
    </ul>
  );
}
