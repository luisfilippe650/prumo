import { useEffect, useState, type FormEvent } from "react";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { calcularImpacto, type Impacto } from "../impacto";
import { formatarMes, formatarReais, reaisParaCentavos } from "../formatacao";
import { Aviso, Campo } from "./basicos";
import { t } from "../i18n";

const MESES_NA_SIMULACAO = 12;
const ESPERA_ANTES_DE_SIMULAR_MS = 250;

interface Props {
  mesAtual: string;
  aoFechar: () => void;
  aoSalvar: (compraId: number, descricao: string) => void;
}

export function CadastroRapido({ mesAtual, aoFechar, aoSalvar }: Props) {
  const { dados, erro: erroAoCarregar } = usarDados(async () => ({
    contas: await api.listarContas(),
    categorias: await api.listarCategorias(),
    parcelas: await api.listarParcelas(),
  }));

  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [parcelas, setParcelas] = useState("1");
  const [contaEscolhida, setContaEscolhida] = useState<number>();
  const [categoriaEscolhida, setCategoriaEscolhida] = useState<number | null>(null);
  const [maisOpcoes, setMaisOpcoes] = useState(false);
  const [primeiroMes, setPrimeiroMes] = useState(mesAtual);
  const [pessoa, setPessoa] = useState("");
  const [impacto, setImpacto] = useState<Impacto>();
  const [problema, setProblema] = useState<string>();

  // A conta da última compra cadastrada vem pré-selecionada.
  const ultimaContaUsada = dados?.parcelas.at(-1)?.contaId;
  const contaId = contaEscolhida ?? ultimaContaUsada ?? dados?.contas[0]?.id;

  const valorEmCentavos = reaisParaCentavos(valor);
  const totalDeParcelas = Number(parcelas);
  const parcelasValidas = Number.isInteger(totalDeParcelas) && totalDeParcelas >= 1 && totalDeParcelas <= 120;
  const pessoaDaDivisao = pessoa.trim();

  // Mostra o impacto no mês assim que o valor e as parcelas fazem sentido.
  useEffect(() => {
    if (valorEmCentavos === null || valorEmCentavos <= 0 || !parcelasValidas || contaId === undefined) {
      setImpacto(undefined);
      return;
    }
    let cancelado = false;
    const temporizador = setTimeout(async () => {
      try {
        const simulacao = await api.simular({
          quantidade: MESES_NA_SIMULACAO,
          mesInicial: primeiroMes,
          mudanca: {
            tipo: "nova_compra",
            compra: { contaId, categoriaId: categoriaEscolhida, descricao: descricao || t("Nova compra"), valorParcelaCentavos: valorEmCentavos, totalParcelas: totalDeParcelas, primeiroMes },
            ...(pessoaDaDivisao ? { divisao: { pessoa: pessoaDaDivisao } } : {}),
          },
        });
        if (!cancelado) setImpacto(calcularImpacto(simulacao));
      } catch {
        if (!cancelado) setImpacto(undefined);
      }
    }, ESPERA_ANTES_DE_SIMULAR_MS);
    return () => {
      cancelado = true;
      clearTimeout(temporizador);
    };
  }, [valorEmCentavos, totalDeParcelas, parcelasValidas, contaId, categoriaEscolhida, primeiroMes, pessoaDaDivisao, descricao]);

  useEffect(() => {
    const aoApertarTecla = (evento: KeyboardEvent) => evento.key === "Escape" && aoFechar();
    window.addEventListener("keydown", aoApertarTecla);
    return () => window.removeEventListener("keydown", aoApertarTecla);
  }, [aoFechar]);

  async function cadastrar(evento: FormEvent) {
    evento.preventDefault();
    if (valorEmCentavos === null || valorEmCentavos <= 0) return setProblema(t("Digite o valor da parcela, por exemplo 59,90"));
    if (!parcelasValidas) return setProblema(t("O número de parcelas vai de 1 a 120"));
    if (contaId === undefined) return setProblema(t("Cadastre uma conta em Cadastros antes de registrar compras"));
    try {
      const { compra } = await api.cadastrarCompra({
        contaId,
        categoriaId: categoriaEscolhida,
        descricao,
        valorParcelaCentavos: valorEmCentavos,
        totalParcelas: totalDeParcelas,
        primeiroMes,
        ...(pessoaDaDivisao ? { divisao: { pessoa: pessoaDaDivisao } } : {}),
      });
      aoSalvar(compra.id, compra.descricao);
    } catch (e) {
      setProblema((e as Error).message);
    }
  }

  const semContas = dados !== undefined && dados.contas.length === 0;

  return (
    <div className="fundo-da-folha" onMouseDown={(evento) => evento.target === evento.currentTarget && aoFechar()}>
      <form className="folha" role="dialog" aria-modal="true" aria-labelledby="titulo-da-folha" onSubmit={cadastrar}>
        <h2 id="titulo-da-folha">{t("Nova compra")}</h2>
        {(problema ?? erroAoCarregar) && <Aviso>{problema ?? erroAoCarregar}</Aviso>}
        {semContas && <Aviso tipo="atencao">{t("Cadastre uma conta ou cartão em Cadastros antes de registrar compras.")}</Aviso>}

        <div className="folha-campos">
          <Campo rotulo={t("Descrição")}><input value={descricao} onChange={(e) => setDescricao(e.target.value)} autoFocus required maxLength={120} /></Campo>
          <Campo rotulo={t("Valor da parcela (R$)")}><input value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" placeholder="59,90" required /></Campo>
          <Campo rotulo={t("Parcelas")}><input value={parcelas} onChange={(e) => setParcelas(e.target.value)} type="number" min={1} max={120} required /></Campo>
          <Campo rotulo={t("Conta")}>
            <select value={contaId ?? ""} onChange={(e) => setContaEscolhida(Number(e.target.value))} disabled={semContas}>
              {dados?.contas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </Campo>
        </div>

        <button type="button" className="link-discreto" aria-expanded={maisOpcoes} onClick={() => setMaisOpcoes(!maisOpcoes)}>
          {maisOpcoes ? t("Menos opções") : t("Mais opções")}
        </button>
        {maisOpcoes && (
          <div className="folha-campos">
            <Campo rotulo={t("Primeira parcela em")}><input type="month" value={primeiroMes} onChange={(e) => setPrimeiroMes(e.target.value)} required /></Campo>
            <Campo rotulo={t("Categoria")}>
              <select value={categoriaEscolhida ?? ""} onChange={(e) => setCategoriaEscolhida(e.target.value ? Number(e.target.value) : null)}>
                <option value="">{t("Sem categoria")}</option>
                {dados?.categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </Campo>
            <Campo rotulo={t("Dividir com")}><input value={pessoa} onChange={(e) => setPessoa(e.target.value)} placeholder={t("Nome da pessoa")} maxLength={120} /></Campo>
          </div>
        )}

        {valorEmCentavos !== null && parcelasValidas && (
          <dl className="linhas impacto" aria-live="polite">
            <div className="linha">
              <dt>{t("Total da compra")}</dt>
              <dd>{formatarReais(valorEmCentavos * totalDeParcelas)}</dd>
            </div>
            {impacto && (
              <>
                <div className="linha">
                  <dt>{t("Sobra em {mes}", { mes: formatarMes(impacto.mesDaSobra) })}</dt>
                  <dd><ValorAntesDepois antes={impacto.sobraAntes} depois={impacto.sobraDepois} /></dd>
                </div>
                <div className="linha">
                  <dt>{t("Acumulado em {mes}", { mes: formatarMes(impacto.mesDoAcumulado) })}</dt>
                  <dd><ValorAntesDepois antes={impacto.acumuladoAntes} depois={impacto.acumuladoDepois} /></dd>
                </div>
              </>
            )}
          </dl>
        )}

        <div className="folha-acoes">
          <button type="button" className="secundario" onClick={aoFechar}>{t("Cancelar")}</button>
          <button type="submit" className="primario" disabled={semContas}>{t("Cadastrar")}</button>
        </div>
      </form>
    </div>
  );
}

function ValorAntesDepois({ antes, depois }: { antes: number; depois: number }) {
  return (
    <>
      <span className="antes">{formatarReais(antes)}</span> {t("para")} <strong className={depois < 0 ? "negativo" : undefined}>{formatarReais(depois)}</strong>
    </>
  );
}
