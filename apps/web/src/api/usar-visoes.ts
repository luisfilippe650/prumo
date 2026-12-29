import { useEffect, useRef, useState } from "react";
import { ajustarVisao, type PreferenciasDaTabela, type Visao } from "../visoes";
import { api } from "./cliente";

/**
 * Guarda a configuração de uma tabela no banco (via API), não no navegador:
 * a porta da API muda a cada abertura do app, e com ela a "origem" da página.
 */
export function usarVisoes(chave: string, idsConhecidos: string[], idsPadrao: string[]) {
  const padrao: Visao = { colunas: idsPadrao, ordem: null, filtro: "" };
  const [preferencias, setPreferencias] = useState<PreferenciasDaTabela>({ atual: padrao, salvas: [] });
  const carregou = useRef(false);

  useEffect(() => {
    void api
      .obterPreferencia<PreferenciasDaTabela>(chave)
      .then((guardado) => {
        if (guardado) {
          setPreferencias({
            atual: ajustarVisao(guardado.atual, idsConhecidos, idsPadrao),
            salvas: (guardado.salvas ?? []).map((s) => ({ nome: s.nome, visao: ajustarVisao(s.visao, idsConhecidos, idsPadrao) })),
          });
        }
      })
      .catch(() => undefined) // sem preferências guardadas, vale o padrão
      .finally(() => {
        carregou.current = true;
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  // Grava pouco depois da última mudança, para não gravar a cada tecla do filtro.
  useEffect(() => {
    if (!carregou.current) return;
    const espera = setTimeout(() => void api.salvarPreferencia(chave, preferencias).catch(() => undefined), 400);
    return () => clearTimeout(espera);
  }, [chave, preferencias]);

  const mudarAtual = (parcial: Partial<Visao>) => setPreferencias((p) => ({ ...p, atual: { ...p.atual, ...parcial } }));

  return {
    visao: preferencias.atual,
    salvas: preferencias.salvas,
    mudar: mudarAtual,
    salvarComo: (nome: string) =>
      setPreferencias((p) => ({ ...p, salvas: [...p.salvas.filter((s) => s.nome !== nome), { nome, visao: p.atual }] })),
    usar: (nome: string) => setPreferencias((p) => ({ ...p, atual: p.salvas.find((s) => s.nome === nome)?.visao ?? p.atual })),
    apagar: (nome: string) => setPreferencias((p) => ({ ...p, salvas: p.salvas.filter((s) => s.nome !== nome) })),
    restaurar: () => setPreferencias((p) => ({ ...p, atual: padrao })),
  };
}

export type Visoes = ReturnType<typeof usarVisoes>;
