import type { MetaComProgresso } from "@financas/core";
import { useState, type FormEvent } from "react";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { Aviso, Campo, Carregamento, Titulo, Vazio } from "../componentes/basicos";
import { formatarMes, formatarReais, reaisParaCentavos } from "../formatacao";
import { t } from "../i18n";

function descrever(meta: MetaComProgresso): string {
  if (meta.concluida) return t("Meta concluída");
  if (meta.prazoPassou) return t("O prazo ({mes}) já passou · faltam {valor}", { mes: formatarMes(meta.prazo), valor: formatarReais(meta.faltaCentavos) });
  return t("Faltam {falta} · guardando {porMes} por mês você chega em {mes}", { falta: formatarReais(meta.faltaCentavos), porMes: formatarReais(meta.guardarPorMesCentavos), mes: formatarMes(meta.prazo) });
}

export function Metas({ mesAtual }: { mesAtual: string }) {
  const { dados: metas, carregando, erro, recarregar } = usarDados(() => api.listarMetas());
  const [problema, setProblema] = useState<string>();

  async function executar(acao: () => Promise<unknown>) {
    try {
      setProblema(undefined);
      await acao();
      await recarregar();
    } catch (e) {
      setProblema((e as Error).message);
    }
  }

  function criar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const campos = new FormData(formulario);
    const valor = reaisParaCentavos(String(campos.get("valor")));
    const jaGuardado = String(campos.get("guardado")).trim() ? reaisParaCentavos(String(campos.get("guardado"))) : 0;
    if (valor === null || jaGuardado === null) return setProblema(t("Digite os valores no formato 1.200,00"));
    void executar(async () => {
      await api.criarMeta({ nome: String(campos.get("nome")), valorAlvoCentavos: valor, prazo: String(campos.get("prazo")), guardadoCentavos: jaGuardado });
      formulario.reset();
    });
  }

  function guardar(evento: FormEvent<HTMLFormElement>, meta: MetaComProgresso) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const valor = reaisParaCentavos(String(new FormData(formulario).get("valor")));
    if (valor === null) return setProblema(t("Digite quanto você guardou, por exemplo 200,00"));
    void executar(async () => {
      await api.guardarNaMeta(meta.id, valor);
      formulario.reset();
    });
  }

  return (
    <>
      <Titulo>{t("Metas")}</Titulo>
      {problema && <Aviso>{problema}</Aviso>}
      <Carregamento carregando={carregando} erro={erro}>
        {metas && (
          <>
            {metas.length === 0 && <Vazio>{t("Nenhuma meta ainda. Crie a primeira abaixo, por exemplo uma reserva de emergência.")}</Vazio>}
            {metas.map((meta) => (
              <section className="cartao" key={meta.id}>
                <header>
                  <div>
                    <strong>{meta.nome}</strong>
                    <small>{t("{guardado} de {alvo} · prazo {mes}", { guardado: formatarReais(meta.guardadoCentavos), alvo: formatarReais(meta.valorAlvoCentavos), mes: formatarMes(meta.prazo) })}</small>
                    <small>{descrever(meta)}</small>
                  </div>
                  <span className={`chip situacao ${meta.concluida ? "pago" : meta.prazoPassou ? "atrasado" : ""}`}>{meta.percentual}%</span>
                  <button className="link-perigo" onClick={() => confirm(t("Apagar a meta \"{nome}\"?", { nome: meta.nome })) && executar(() => api.removerMeta(meta.id))}>{t("Apagar")}</button>
                </header>
                <div className="meta-corpo">
                  <div className="barra-trilho" role="progressbar" aria-valuenow={meta.percentual} aria-valuemin={0} aria-valuemax={100} aria-label={t("Progresso de {nome}", { nome: meta.nome })}>
                    <span className={`barra-preenchimento ${meta.concluida ? "completa" : ""}`} style={{ width: `${meta.percentual}%` }} />
                  </div>
                  {!meta.concluida && (
                    <form className="guardei" onSubmit={(e) => guardar(e, meta)}>
                      <input name="valor" inputMode="decimal" placeholder={t("R$ guardados agora")} aria-label={t("Quanto você guardou em {nome}", { nome: meta.nome })} required />
                      <button className="secundario" type="submit">{t("Guardei")}</button>
                    </form>
                  )}
                </div>
              </section>
            ))}

            <h2>{t("Nova meta")}</h2>
            <form className="formulario" onSubmit={criar}>
              <Campo rotulo={t("Nome")}><input name="nome" required maxLength={120} placeholder={t("Reserva de emergência")} /></Campo>
              <Campo rotulo={t("Valor da meta (R$)")}><input name="valor" inputMode="decimal" required /></Campo>
              <Campo rotulo={t("Prazo")}><input name="prazo" type="month" min={mesAtual} required /></Campo>
              <Campo rotulo={t("Já guardado (R$, opcional)")}><input name="guardado" inputMode="decimal" /></Campo>
              <button className="primario" type="submit">{t("Criar meta")}</button>
            </form>
          </>
        )}
      </Carregamento>
    </>
  );
}
