import { avaliarCompra, parcelaDoTotal, type AvaliacaoDeCompra, type Veredito } from "@financas/core";
import { useEffect, useState } from "react";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { Aviso, Campo, Titulo } from "../componentes/basicos";
import { formatarMes, formatarReais, reaisParaCentavos } from "../formatacao";
import { t } from "../i18n";

const MESES_NA_SIMULACAO = 12;
const PARCELAS_COMPARADAS = [1, 3, 6, 10, 12];
const ESPERA_ANTES_DE_SIMULAR_MS = 250;

interface Opcao {
  parcelas: number;
  parcela: number;
  avaliacao: AvaliacaoDeCompra;
}

const FRASE_DO_VEREDITO: Record<Veredito, () => string> = {
  sim: () => t("Pode comprar"),
  apertado: () => t("Dá, mas fica apertado"),
  nao: () => t("Melhor não assim"),
};

/** Pergunta "posso comprar isso?": mostra o efeito nos próximos 12 meses e compara formas de parcelar. */
export function PossoComprar({ mesAtual }: { mesAtual: string }) {
  const { dados } = usarDados(() => api.listarContas());
  const [valor, setValor] = useState("");
  const [parcelas, setParcelas] = useState(1);
  const [opcoes, setOpcoes] = useState<Opcao[]>();
  const [problema, setProblema] = useState<string>();

  const total = reaisParaCentavos(valor);
  const contaId = dados?.[0]?.id;

  useEffect(() => {
    if (total === null || total <= 0 || contaId === undefined) {
      setOpcoes(undefined);
      return;
    }
    let cancelado = false;
    const temporizador = setTimeout(async () => {
      try {
        const quantidades = [...new Set([...PARCELAS_COMPARADAS, parcelas])].sort((a, b) => a - b);
        const resultado = await Promise.all(
          quantidades.map(async (n) => {
            const parcela = parcelaDoTotal(total, n);
            const simulacao = await api.simular({
              quantidade: MESES_NA_SIMULACAO,
              mesInicial: mesAtual,
              mudanca: { tipo: "nova_compra", compra: { contaId, categoriaId: null, descricao: t("Nova compra"), valorParcelaCentavos: parcela, totalParcelas: n, primeiroMes: mesAtual } },
            });
            return { parcelas: n, parcela, avaliacao: avaliarCompra(simulacao) };
          }),
        );
        if (!cancelado) {
          setOpcoes(resultado);
          setProblema(undefined);
        }
      } catch (e) {
        if (!cancelado) setProblema((e as Error).message);
      }
    }, ESPERA_ANTES_DE_SIMULAR_MS);
    return () => {
      cancelado = true;
      clearTimeout(temporizador);
    };
  }, [total, parcelas, contaId, mesAtual]);

  const escolhida = opcoes?.find((o) => o.parcelas === parcelas);

  return (
    <>
      <Titulo>{t("Posso comprar?")}</Titulo>
      <p className="ajuda">{t("Digite o preço e veja como ele pesa nos próximos 12 meses, com os seus gastos fixos, parcelas e rendas. Nada é gravado.")}</p>
      {dados?.length === 0 && <Aviso tipo="atencao">{t("Cadastre uma conta (cartão) em Cadastros para usar a simulação.")}</Aviso>}
      {problema && <Aviso>{problema}</Aviso>}

      <div className="formulario">
        <Campo rotulo={t("Preço total (R$)")}>
          <input value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" placeholder="1200,00" autoFocus />
        </Campo>
        <Campo rotulo={t("Parcelas")}>
          <input type="number" min={1} max={24} value={parcelas} onChange={(e) => setParcelas(Math.min(24, Math.max(1, Number(e.target.value) || 1)))} />
        </Campo>
      </div>
      {valor !== "" && total === null && <p className="ajuda negativo" role="alert">{t("Digite o valor, por exemplo 1200,00")}</p>}

      {escolhida && total !== null && (
        <>
          <div className={`veredito veredito-${escolhida.avaliacao.veredito}`} aria-live="polite">
            <strong>{FRASE_DO_VEREDITO[escolhida.avaliacao.veredito]()}</strong>
            <span>{explicar(escolhida, total)}</span>
          </div>

          <h2>{t("Como parcelar")}</h2>
          <div className="grupo">
            <table>
              <thead>
                <tr><th>{t("Parcelas")}</th><th>{t("Valor da parcela")}</th><th>{t("Pior mês")}</th><th>{t("Resultado")}</th></tr>
              </thead>
              <tbody>
                {opcoes?.map((o) => (
                  <tr key={o.parcelas} className={o.parcelas === parcelas ? "linha-escolhida" : ""}>
                    <td><button className="link-discreto" onClick={() => setParcelas(o.parcelas)}>{o.parcelas}x</button></td>
                    <td>{formatarReais(o.parcela)}</td>
                    <td>{o.avaliacao.piorMes ? `${formatarMes(o.avaliacao.piorMes)}: ${formatarReais(o.avaliacao.sobraNoPiorMes)}` : "—"}</td>
                    <td className={`resultado-${o.avaliacao.veredito}`}>{FRASE_DO_VEREDITO[o.avaliacao.veredito]()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

function explicar({ parcelas, parcela, avaliacao }: Opcao, total: number): string {
  const preco = parcelas === 1 ? t("{total} à vista", { total: formatarReais(total) }) : t("{n}x de {parcela}", { n: parcelas, parcela: formatarReais(parcela) });
  if (avaliacao.piorMes === null) return `${preco}. ${t("Não muda a sobra de nenhum mês.")}`;
  const pior = t("Em {mes} a sobra fica em {valor}.", { mes: formatarMes(avaliacao.piorMes), valor: formatarReais(avaliacao.sobraNoPiorMes) });
  const vermelho = avaliacao.mesesQueFicamNoVermelho.length > 0
    ? ` ${t("Fecha no vermelho em: {meses}.", { meses: avaliacao.mesesQueFicamNoVermelho.map(formatarMes).join(", ") })}`
    : "";
  return `${preco}. ${pior}${vermelho}`;
}
