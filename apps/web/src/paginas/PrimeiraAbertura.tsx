import { CATEGORIAS_SUGERIDAS } from "@financas/core";
import { useState, type FormEvent } from "react";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { Aviso, Campo, Carregamento } from "../componentes/basicos";
import { formatarReais, reaisParaCentavos } from "../formatacao";
import { primeiroMesDaCompra } from "../primeira-abertura";
import { t } from "../i18n";

const PASSOS = ["Saldo e renda", "Contas e cartões", "Parcelas em andamento"]; // traduzidos ao desenhar

interface Props {
  mesAtual: string;
  aoConcluir: () => void;
}

export function PrimeiraAbertura({ mesAtual, aoConcluir }: Props) {
  const [passo, setPasso] = useState(0);
  const [saldo, setSaldo] = useState("");
  const [renda, setRenda] = useState("");
  const [criarCategorias, setCriarCategorias] = useState(true);
  const [problema, setProblema] = useState<string>();

  const cadastrados = usarDados(async () => ({ contas: await api.listarContas(), parcelas: await api.listarParcelas() }));

  async function tentar(acao: () => Promise<unknown>) {
    try {
      setProblema(undefined);
      await acao();
      await cadastrados.recarregar();
    } catch (e) {
      setProblema((e as Error).message);
    }
  }

  function continuarDoPrimeiroPasso(evento: FormEvent) {
    evento.preventDefault();
    if (reaisParaCentavos(saldo) === null) return setProblema(t("Digite o saldo no formato 1.234,56. Se estiver zerado, digite 0."));
    if (renda.trim() && reaisParaCentavos(renda) === null) return setProblema(t("Digite a renda no formato 3.500,00"));
    setProblema(undefined);
    setPasso(1);
  }

  /** O saldo inicial é gravado por último: é ele que marca a configuração como concluída. */
  async function concluir() {
    await tentar(async () => {
      if (criarCategorias) {
        const jaExistem = (await api.listarCategorias()).map((c) => c.nome);
        for (const nome of CATEGORIAS_SUGERIDAS.map((n) => t(n)).filter((n) => !jaExistem.includes(n))) await api.criarCategoria({ nome });
      }
      const rendaEmCentavos = reaisParaCentavos(renda);
      const jaTemRenda = (await api.listarLancamentosFixos()).some((l) => l.tipo === "renda");
      if (rendaEmCentavos && !jaTemRenda) {
        await api.criarLancamentoFixo({ nome: t("Salário"), tipo: "renda", valorCentavos: rendaEmCentavos, mesInicio: mesAtual, mesFim: null, categoriaId: null });
      }
      await api.definirSaldoInicial({ mes: mesAtual, valorCentavos: reaisParaCentavos(saldo) ?? 0 });
      aoConcluir();
    });
  }

  function adicionarConta(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const campos = new FormData(formulario);
    void tentar(async () => {
      await api.criarConta({ nome: String(campos.get("nome")), diaVencimento: Number(campos.get("dia")) });
      formulario.reset();
    });
  }

  function adicionarParcelamento(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const campos = new FormData(formulario);
    const valor = reaisParaCentavos(String(campos.get("valor")));
    const atual = Number(campos.get("atual"));
    const total = Number(campos.get("total"));
    if (valor === null) return setProblema(t("Digite o valor da parcela, por exemplo 59,90"));
    if (!(atual >= 1 && atual <= total)) return setProblema(t("A parcela atual precisa estar entre 1 e o total de parcelas"));
    void tentar(async () => {
      await api.cadastrarCompra({
        contaId: Number(campos.get("conta")),
        categoriaId: null,
        descricao: String(campos.get("descricao")),
        valorParcelaCentavos: valor,
        totalParcelas: total,
        primeiroMes: primeiroMesDaCompra(mesAtual, atual),
      });
      formulario.reset();
    });
  }

  return (
    <div className="boas-vindas">
      <p className="passo">{t("Passo {atual} de {total}", { atual: passo + 1, total: PASSOS.length })} · {t(PASSOS[passo])}</p>
      {problema && <Aviso>{problema}</Aviso>}

      {passo === 0 && (
        <form onSubmit={continuarDoPrimeiroPasso}>
          <h1>{t("Vamos começar")}</h1>
          <p className="ajuda">{t("Três perguntas rápidas para o app já mostrar quanto sobra no mês. Tudo fica só neste computador.")}</p>
          <div className="formulario formulario-vertical">
            <Campo rotulo={t("Quanto você tem hoje, somando suas contas? (R$)")}><input value={saldo} onChange={(e) => setSaldo(e.target.value)} inputMode="decimal" placeholder="1.500,00" required autoFocus /></Campo>
            <Campo rotulo={t("Quanto você recebe por mês? (R$, opcional)")}><input value={renda} onChange={(e) => setRenda(e.target.value)} inputMode="decimal" placeholder="3.500,00" /></Campo>
            <label className="caixa-de-marcar">
              <input type="checkbox" checked={criarCategorias} onChange={(e) => setCriarCategorias(e.target.checked)} />
              {t("Criar categorias sugeridas ({lista})", { lista: CATEGORIAS_SUGERIDAS.map((n) => t(n)).join(", ") })}
            </label>
            <button className="primario" type="submit">{t("Continuar")}</button>
          </div>
        </form>
      )}

      {passo === 1 && (
        <>
          <h1>{t("Contas e cartões")}</h1>
          <p className="ajuda">{t("Cadastre os cartões ou contas onde caem as faturas. Dá para adicionar outros depois.")}</p>
          <Carregamento carregando={cadastrados.carregando} erro={cadastrados.erro}>
            {cadastrados.dados && cadastrados.dados.contas.length > 0 && (
              <ul className="lista">
                {cadastrados.dados.contas.map((c) => <li key={c.id}><span>{c.nome} <small>{t("vence dia {dia}", { dia: c.diaVencimento })}</small></span></li>)}
              </ul>
            )}
          </Carregamento>
          <form className="formulario" onSubmit={adicionarConta}>
            <Campo rotulo={t("Nome")}><input name="nome" required maxLength={120} placeholder={t("Cartão Roxo")} /></Campo>
            <Campo rotulo={t("Dia do vencimento")}><input name="dia" type="number" min={1} max={31} required /></Campo>
            <button className="secundario" type="submit">{t("Adicionar")}</button>
          </form>
          <div className="acoes-do-passo">
            <button className="secundario" onClick={() => setPasso(0)}>{t("Voltar")}</button>
            <button className="primario" onClick={() => setPasso(2)}>{t("Continuar")}</button>
          </div>
        </>
      )}

      {passo === 2 && (
        <>
          <h1>{t("Parcelas em andamento")}</h1>
          <p className="ajuda">{t("Compras que você ainda está pagando. Informe em qual parcela está hoje e o app calcula quando termina.")}</p>
          <Carregamento carregando={cadastrados.carregando} erro={cadastrados.erro}>
            {cadastrados.dados && cadastrados.dados.parcelas.length > 0 && (
              <ul className="lista">
                {cadastrados.dados.parcelas.map((p) => (
                  <li key={p.compraId}><span>{p.descricao} <small>{formatarReais(p.valorParcelaCentavos)} · {t("parcela {atual} de {total}", { atual: p.parcelaAtual ?? "—", total: p.totalParcelas })}</small></span></li>
                ))}
              </ul>
            )}
            {cadastrados.dados && cadastrados.dados.contas.length === 0 ? (
              <Aviso tipo="atencao">{t("Volte e cadastre ao menos uma conta para registrar parcelas. Você também pode pular esta etapa.")}</Aviso>
            ) : (
              <form className="formulario" onSubmit={adicionarParcelamento}>
                <Campo rotulo={t("Descrição")}><input name="descricao" required maxLength={120} /></Campo>
                <Campo rotulo={t("Conta")}>
                  <select name="conta">{cadastrados.dados?.contas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>
                </Campo>
                <Campo rotulo={t("Valor da parcela (R$)")}><input name="valor" inputMode="decimal" required /></Campo>
                <Campo rotulo={t("Parcela atual")}><input name="atual" type="number" min={1} defaultValue={1} required /></Campo>
                <Campo rotulo={t("Total de parcelas")}><input name="total" type="number" min={1} max={120} defaultValue={1} required /></Campo>
                <button className="secundario" type="submit">{t("Adicionar")}</button>
              </form>
            )}
          </Carregamento>
          <div className="acoes-do-passo">
            <button className="secundario" onClick={() => setPasso(1)}>{t("Voltar")}</button>
            <button className="primario" onClick={concluir}>{t("Começar a usar")}</button>
          </div>
        </>
      )}
    </div>
  );
}
