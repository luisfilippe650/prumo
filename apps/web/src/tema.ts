import { useSyncExternalStore } from "react";
import { api } from "./api/cliente";

export type Tema = "sistema" | "claro" | "escuro";

const CHAVE_DA_PREFERENCIA = "tema";
const TEMAS: Tema[] = ["sistema", "claro", "escuro"];

let escolhido: Tema = "sistema";
const ouvintes = new Set<() => void>();

/** "sistema" não marca nada no documento: aí vale a preferência do sistema (ver estilo.css). */
function aplicar(tema: Tema) {
  escolhido = tema;
  if (tema === "sistema") document.documentElement.removeAttribute("data-tema");
  else document.documentElement.dataset.tema = tema;
  ouvintes.forEach((avisar) => avisar());
}

export const usarTema = () =>
  useSyncExternalStore(
    (avisar) => {
      ouvintes.add(avisar);
      return () => ouvintes.delete(avisar);
    },
    () => escolhido,
  );

export function carregarTema(): void {
  void api
    .obterPreferencia<{ tema: Tema }>(CHAVE_DA_PREFERENCIA)
    .then((guardado) => guardado && TEMAS.includes(guardado.tema) && aplicar(guardado.tema))
    .catch(() => undefined);
}

export function trocarTema(novo: Tema): void {
  aplicar(novo);
  void api.salvarPreferencia(CHAVE_DA_PREFERENCIA, { tema: novo }).catch(() => undefined);
}
