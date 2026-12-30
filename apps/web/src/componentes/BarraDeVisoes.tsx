import { useState, type FormEvent } from "react";
import type { Visoes } from "../api/usar-visoes";
import { alternarColuna, moverColuna, type ColunaDefinida } from "../visoes";
import { t } from "../i18n";

interface Props<T> {
  visoes: Visoes;
  colunas: Array<ColunaDefinida<T>>;
  /** Só tabelas deixam escolher e reordenar colunas; listas de cartões só filtram e ordenam. */
  escolherColunas?: boolean;
  placeholderDoFiltro: string;
}

export function BarraDeVisoes<T>({ visoes, colunas, escolherColunas = false, placeholderDoFiltro }: Props<T>) {
  const { visao } = visoes;
  const [painelAberto, setPainelAberto] = useState(false);
  const [nomeNovo, setNomeNovo] = useState<string>();
  const todas = colunas.map((c) => c.id);
  const titulo = (id: string) => colunas.find((c) => c.id === id)?.titulo ?? id;

  function salvar(evento: FormEvent) {
    evento.preventDefault();
    if (nomeNovo?.trim()) visoes.salvarComo(nomeNovo.trim());
    setNomeNovo(undefined);
  }

  return (
    <div className="barra-de-visoes">
      <input
        className="filtro"
        type="search"
        value={visao.filtro}
        onChange={(e) => visoes.mudar({ filtro: e.target.value })}
        placeholder={placeholderDoFiltro}
        aria-label={t("Filtrar")}
      />
      <label className="ordenar">
        {t("Ordenar por")}
        <select
          value={visao.ordem?.coluna ?? ""}
          onChange={(e) => visoes.mudar({ ordem: e.target.value ? { coluna: e.target.value, direcao: visao.ordem?.direcao ?? "asc" } : null })}
        >
          <option value="">{t("Ordem de cadastro")}</option>
          {colunas.map((c) => <option key={c.id} value={c.id}>{c.titulo}</option>)}
        </select>
      </label>
      {visao.ordem && (
        <button className="secundario" onClick={() => visoes.mudar({ ordem: { ...visao.ordem!, direcao: visao.ordem!.direcao === "asc" ? "desc" : "asc" } })}>
          {visao.ordem.direcao === "asc" ? "Crescente" : "Decrescente"}
        </button>
      )}
      {escolherColunas && (
        <button className="secundario" aria-expanded={painelAberto} onClick={() => setPainelAberto(!painelAberto)}>{t("Colunas")}</button>
      )}

      <span className="espaco" />
      {visoes.salvas.length > 0 && (
        <select aria-label={t("Visões salvas")} value="" onChange={(e) => e.target.value && visoes.usar(e.target.value)}>
          <option value="">{t("Minhas visões")}</option>
          {visoes.salvas.map((s) => <option key={s.nome} value={s.nome}>{s.nome}</option>)}
        </select>
      )}
      {nomeNovo === undefined ? (
        <button className="secundario" onClick={() => setNomeNovo("")}>{t("Salvar visão")}</button>
      ) : (
        <form className="nome-da-visao" onSubmit={salvar}>
          <input autoFocus value={nomeNovo} onChange={(e) => setNomeNovo(e.target.value)} placeholder={t("Nome da visão")} maxLength={40} aria-label={t("Nome da visão")} />
          <button className="primario" type="submit">{t("Salvar")}</button>
          <button className="secundario" type="button" onClick={() => setNomeNovo(undefined)}>{t("Cancelar")}</button>
        </form>
      )}
      <button className="secundario" onClick={visoes.restaurar}>{t("Restaurar")}</button>

      {escolherColunas && painelAberto && (
        <div className="painel-colunas grupo">
          <p className="ajuda">{t("Marque as colunas que quer ver e use as setas para mudar a ordem.")}</p>
          <ul>
            {[...visao.colunas, ...todas.filter((id) => !visao.colunas.includes(id))].map((id) => {
              const visivel = visao.colunas.includes(id);
              return (
                <li key={id}>
                  <label>
                    <input type="checkbox" checked={visivel} onChange={() => visoes.mudar({ colunas: alternarColuna(visao.colunas, id, todas) })} />
                    {titulo(id)}
                  </label>
                  {visivel && (
                    <span>
                      <button className="botao-icone" aria-label={t("Mover {nome} para a esquerda", { nome: titulo(id) })} onClick={() => visoes.mudar({ colunas: moverColuna(visao.colunas, id, -1) })}>↑</button>
                      <button className="botao-icone" aria-label={t("Mover {nome} para a direita", { nome: titulo(id) })} onClick={() => visoes.mudar({ colunas: moverColuna(visao.colunas, id, 1) })}>↓</button>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {visoes.salvas.length > 0 && (
        <div className="visoes-salvas">
          {visoes.salvas.map((s) => (
            <span key={s.nome} className="chip situacao">
              {s.nome}
              <button className="botao-icone" aria-label={t("Apagar a visão {nome}", { nome: s.nome })} onClick={() => visoes.apagar(s.nome)}>×</button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
