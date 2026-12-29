import { useState } from "react";
import type { GastoDaCategoria, ResumoMes } from "@financas/core";
import { formatarMes, formatarReais } from "../formatacao";
import { t } from "../i18n";

const LARGURA = 720;
const ALTURA = 260;
const MARGEM = { topo: 16, direita: 16, base: 32, esquerda: 16 };

/** Gráficos por mês: clicar (ou Enter) numa coluna a seleciona, e clicar de novo desmarca. */
interface InteracaoPorMes {
  selecionado?: string;
  aoSelecionar?: (mes: string) => void;
}

/** Faixa clicável sobre a coluna inteira de um mês, para acertar o clique mesmo em barras pequenas. */
function AreaClicavel({ mes, x, largura, altura, selecionado, aoSelecionar, descricao }: InteracaoPorMes & { mes: string; x: number; largura: number; altura: number; descricao: string }) {
  if (!aoSelecionar) return null;
  return (
    <rect
      x={x} y={0} width={largura} height={altura}
      className="grafico-area"
      role="button" tabIndex={0} aria-pressed={selecionado === mes} aria-label={descricao}
      onClick={() => aoSelecionar(mes)}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), aoSelecionar(mes))}
    />
  );
}

/** Linha (ou área) de qualquer valor mês a mês, com a linha do zero para mostrar quando fica negativo. */
export function GraficoDeLinha({ meses, valorDe, rotuloDoValor, formatar = formatarReais, area = false, selecionado, aoSelecionar }: { meses: ResumoMes[]; valorDe: (m: ResumoMes) => number; rotuloDoValor: string; formatar?: (valor: number) => string; area?: boolean } & InteracaoPorMes) {
  const valores = meses.map(valorDe);
  const minimo = Math.min(0, ...valores);
  const maximo = Math.max(0, ...valores);
  const intervalo = maximo - minimo || 1;

  const larguraUtil = LARGURA - MARGEM.esquerda - MARGEM.direita;
  const alturaUtil = ALTURA - MARGEM.topo - MARGEM.base;
  const largura = larguraUtil / meses.length;
  const x = (indice: number) => MARGEM.esquerda + (meses.length === 1 ? larguraUtil / 2 : (indice / (meses.length - 1)) * larguraUtil);
  const y = (valor: number) => MARGEM.topo + ((maximo - valor) / intervalo) * alturaUtil;

  const pontos = meses.map((m, i) => `${x(i)},${y(valorDe(m))}`).join(" ");
  const preenchimento = `${x(0)},${y(0)} ${pontos} ${x(meses.length - 1)},${y(0)}`;

  return (
    <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} className="grafico" role="img" aria-label={rotuloDoValor}>
      <line x1={MARGEM.esquerda} x2={LARGURA - MARGEM.direita} y1={y(0)} y2={y(0)} className="grafico-zero" />
      {area && <polygon points={preenchimento} className="grafico-area-preenchida" />}
      <polyline points={pontos} className="grafico-linha" />
      {meses.map((m, i) => {
        const valor = valorDe(m);
        return (
          <g key={m.mes} className={selecionado === m.mes ? "grafico-coluna selecionada" : "grafico-coluna"}>
            <circle cx={x(i)} cy={y(valor)} r={selecionado === m.mes ? 6 : 4} className={valor < 0 ? "grafico-ponto negativo" : "grafico-ponto"}>
              <title>{`${formatarMes(m.mes)}: ${formatar(valor)}`}</title>
            </circle>
            <AreaClicavel mes={m.mes} x={x(i) - largura / 2} largura={largura} altura={ALTURA} selecionado={selecionado} aoSelecionar={aoSelecionar} descricao={`${formatarMes(m.mes)}: ${formatar(valor)}`} />
            <text x={x(i)} y={ALTURA - 10} textAnchor="middle" className="grafico-rotulo">
              {formatarMes(m.mes).slice(0, 3)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** O acumulado mês a mês, o gráfico de linha de sempre. */
export const GraficoDoAcumulado = (props: { meses: ResumoMes[] } & InteracaoPorMes) => (
  <GraficoDeLinha {...props} valorDe={(m) => m.acumulado} rotuloDoValor={t("Acumulado mês a mês")} />
);

/** Uma barra por mês. O valor exato aparece ao passar o mouse e na tabela da página. */
export function GraficoDeBarras({ meses, valorDe, rotuloDoValor, formatar = formatarReais, selecionado, aoSelecionar }: { meses: ResumoMes[]; valorDe: (m: ResumoMes) => number; rotuloDoValor: string; formatar?: (valor: number) => string } & InteracaoPorMes) {
  const maximo = Math.max(1, ...meses.map(valorDe));
  const larguraUtil = LARGURA - MARGEM.esquerda - MARGEM.direita;
  const alturaUtil = ALTURA - MARGEM.topo - MARGEM.base;
  const largura = larguraUtil / meses.length;
  const larguraDaBarra = largura * 0.58;

  return (
    <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} className="grafico" role="img" aria-label={rotuloDoValor}>
      <text x={MARGEM.esquerda} y={MARGEM.topo - 4} className="grafico-rotulo">{formatar(maximo)}</text>
      <line x1={MARGEM.esquerda} x2={LARGURA - MARGEM.direita} y1={ALTURA - MARGEM.base} y2={ALTURA - MARGEM.base} className="grafico-zero" />
      {meses.map((m, i) => {
        const altura = (valorDe(m) / maximo) * alturaUtil;
        const x = MARGEM.esquerda + i * largura + (largura - larguraDaBarra) / 2;
        return (
          <g key={m.mes} className={selecionado === m.mes ? "grafico-coluna selecionada" : "grafico-coluna"}>
            <rect x={x} y={ALTURA - MARGEM.base - altura} width={larguraDaBarra} height={altura} rx={5} className="grafico-barra">
              <title>{`${formatarMes(m.mes)}: ${formatar(valorDe(m))}`}</title>
            </rect>
            <AreaClicavel mes={m.mes} x={MARGEM.esquerda + i * largura} largura={largura} altura={ALTURA} selecionado={selecionado} aoSelecionar={aoSelecionar} descricao={`${formatarMes(m.mes)}: ${formatar(valorDe(m))}`} />
            <text x={x + larguraDaBarra / 2} y={ALTURA - 10} textAnchor="middle" className="grafico-rotulo">{formatarMes(m.mes).slice(0, 3)}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Uma linha por categoria, da maior para a menor. Com `detalhe`, clicar numa linha mostra o texto dela. */
export function BarrasHorizontais({ itens, detalhe }: { itens: GastoDaCategoria[]; detalhe?: (item: GastoDaCategoria) => string }) {
  const [aberto, setAberto] = useState<string | number>();
  const maior = Math.max(1, ...itens.map((i) => i.valorCentavos));
  return (
    <ul className="barras-horizontais">
      {itens.map((item) => {
        const chave = item.categoriaId ?? "sem-categoria";
        const mostrando = detalhe !== undefined && aberto === chave;
        return (
          <li key={chave} className={detalhe ? "clicavel" : undefined}>
            <span className="barra-nome">
              {detalhe ? <button className="barra-botao" aria-expanded={mostrando} onClick={() => setAberto(mostrando ? undefined : chave)}>{item.nome}</button> : item.nome}
            </span>
            <span className="barra-trilho">
              <span className={item.categoriaId === null ? "barra-preenchimento neutra" : "barra-preenchimento"} style={{ width: `${(item.valorCentavos / maior) * 100}%` }} />
            </span>
            <span className="barra-valor">{formatarReais(item.valorCentavos)}</span>
            {mostrando && <small className="barra-detalhe">{detalhe(item)}</small>}
          </li>
        );
      })}
    </ul>
  );
}
