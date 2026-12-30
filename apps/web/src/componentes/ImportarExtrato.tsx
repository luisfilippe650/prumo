import { criarClassificador, lerExtrato, type LinhaDeExtrato } from "@financas/core";
import { useMemo, useState, type ChangeEvent } from "react";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { formatarReais } from "../formatacao";
import { t } from "../i18n";
import { Aviso, Campo } from "./basicos";

/**
 * Importa um extrato ou fatura (OFX ou CSV) como compras à vista, depois de a pessoa revisar cada linha.
 * O arquivo é lido aqui na tela e nunca sai do computador.
 */
export function ImportarExtrato({ aoImportar }: { aoImportar: () => void }) {
  const { dados } = usarDados(async () => ({ contas: await api.listarContas(), categorias: await api.listarCategorias(), parcelas: await api.listarParcelas() }));
  const [linhas, setLinhas] = useState<LinhaDeExtrato[]>();
  const [escolhidas, setEscolhidas] = useState<Set<number>>(new Set());
  const [positivosSaoGastos, setPositivosSaoGastos] = useState(false);
  const [contaId, setContaId] = useState<number>();
  // Categoria de cada linha (pelo índice): começa com o palpite do app e a pessoa pode trocar.
  const [categoriasDasLinhas, setCategoriasDasLinhas] = useState<Record<number, number | null>>({});
  const [mensagem, setMensagem] = useState<string>();
  const [ocupado, setOcupado] = useState(false);

  const classificar = useMemo(() => {
    const categorias = dados?.categorias ?? [];
    const idPorNome = new Map(categorias.map((c) => [c.nome, c.id]));
    const exemplos = (dados?.parcelas ?? []).flatMap((p) => {
      const categoriaId = p.categoria === null ? undefined : idPorNome.get(p.categoria);
      return categoriaId === undefined ? [] : [{ descricao: p.descricao, categoriaId }];
    });
    return criarClassificador(exemplos, categorias);
  }, [dados]);

  const gasto = (l: LinhaDeExtrato) => (positivosSaoGastos ? l.valorCentavos > 0 : l.valorCentavos < 0);
  const jaCadastrada = (l: LinhaDeExtrato) =>
    dados?.parcelas.some((p) => p.totalParcelas === 1 && p.primeiroMes === l.data.slice(0, 7) && p.descricao === l.descricao && p.valorParcelaCentavos === Math.abs(l.valorCentavos)) ?? false;

  function escolherPadrao(lidas: LinhaDeExtrato[], invertido: boolean) {
    const ehGasto = (l: LinhaDeExtrato) => (invertido ? l.valorCentavos > 0 : l.valorCentavos < 0);
    setEscolhidas(new Set(lidas.flatMap((l, i) => (ehGasto(l) && !jaCadastrada(l) ? [i] : []))));
  }

  async function aoEscolherArquivo(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!arquivo) return;
    setMensagem(undefined);
    const lidas = lerExtrato(await arquivo.text());
    setLinhas(lidas);
    setCategoriasDasLinhas(Object.fromEntries(lidas.map((l, i) => [i, classificar(l.descricao)])));
    if (lidas.length === 0) setMensagem(t("Não consegui ler este arquivo. Use um extrato OFX ou um CSV com colunas de data, descrição e valor."));
    // Fatura de cartão costuma trazer os gastos como valores positivos; se quase tudo é positivo, já marca a opção.
    const invertido = lidas.length > 0 && lidas.filter((l) => l.valorCentavos > 0).length > lidas.length * 0.8;
    setPositivosSaoGastos(invertido);
    escolherPadrao(lidas, invertido);
  }

  function mudarSentido(invertido: boolean) {
    setPositivosSaoGastos(invertido);
    if (linhas) escolherPadrao(linhas, invertido);
  }

  async function importar() {
    const conta = contaId ?? dados?.contas[0]?.id;
    if (!linhas || conta === undefined) return;
    setOcupado(true);
    setMensagem(undefined);
    try {
      const marcadas = linhas.flatMap((l, i) => (escolhidas.has(i) ? [{ l, i }] : []));
      for (const { l, i } of marcadas) {
        await api.cadastrarCompra({ contaId: conta, categoriaId: categoriasDasLinhas[i] ?? null, descricao: l.descricao, valorParcelaCentavos: Math.abs(l.valorCentavos), totalParcelas: 1, primeiroMes: l.data.slice(0, 7) });
      }
      setLinhas(undefined);
      setMensagem(t("{n} gastos importados.", { n: marcadas.length }));
      aoImportar();
    } catch (e) {
      setMensagem((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  const alternar = (i: number) => setEscolhidas((atual) => new Set(atual.has(i) ? [...atual].filter((x) => x !== i) : [...atual, i]));

  return (
    <section className="importar-extrato" aria-label={t("Importar extrato")}>
      <h2>{t("Importar extrato")}</h2>
      <p className="ajuda">{t("Escolha o extrato ou a fatura do banco (OFX ou CSV). O app sugere a categoria pelo que você já categorizou e pelos estabelecimentos mais comuns. Você revisa tudo antes de gravar, e o arquivo não sai do seu computador.")}</p>
      {dados?.contas.length === 0 ? (
        <Aviso tipo="atencao">{t("Cadastre uma conta (cartão) em Cadastros antes de importar.")}</Aviso>
      ) : (
        <input type="file" accept=".ofx,.csv,.txt" onChange={(e) => void aoEscolherArquivo(e)} aria-label={t("Arquivo do extrato")} />
      )}
      {mensagem && <p className="ajuda" role="status">{mensagem}</p>}

      {linhas && linhas.length > 0 && (
        <>
          <div className="formulario">
            <Campo rotulo={t("Conta")}>
              <select value={contaId ?? dados?.contas[0]?.id} onChange={(e) => setContaId(Number(e.target.value))}>
                {dados?.contas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </Campo>
          </div>
          <label className="caixa-de-marcar">
            <input type="checkbox" checked={positivosSaoGastos} onChange={(e) => mudarSentido(e.target.checked)} />
            {t("Neste arquivo os gastos são valores positivos (fatura de cartão)")}
          </label>
          <div className="grupo">
            <table>
              <thead>
                <tr><th /><th>{t("Data")}</th><th>{t("Descrição")}</th><th>{t("Categoria")}</th><th>{t("Valor")}</th></tr>
              </thead>
              <tbody>
                {linhas.map((l, i) => (
                  <tr key={i} className={gasto(l) ? "" : "linha-apagada"}>
                    <td><input type="checkbox" checked={escolhidas.has(i)} onChange={() => alternar(i)} aria-label={t("Importar {nome}", { nome: l.descricao })} /></td>
                    <td>{l.data}</td>
                    <td>{l.descricao}{jaCadastrada(l) && <small> · {t("já cadastrada")}</small>}</td>
                    <td>
                      <select value={categoriasDasLinhas[i] ?? ""} aria-label={t("Categoria de {nome}", { nome: l.descricao })} onChange={(e) => setCategoriasDasLinhas({ ...categoriasDasLinhas, [i]: e.target.value ? Number(e.target.value) : null })}>
                        <option value="">{t("Sem categoria")}</option>
                        {dados?.categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                      </select>
                    </td>
                    <td>{formatarReais(Math.abs(l.valorCentavos))}{!gasto(l) && <small> · {t("entrada")}</small>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="primario" disabled={ocupado || escolhidas.size === 0} onClick={() => void importar()}>
            {ocupado ? t("Importando…") : t("Importar {n} gastos", { n: escolhidas.size })}
          </button>
        </>
      )}
    </section>
  );
}
