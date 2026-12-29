import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "./api/cliente";
import { definirIdiomaDoApp, idiomaDoApp, t, type Idioma } from "./i18n-nucleo";

export { idiomaDoApp, t, type Idioma };

const CHAVE_DA_PREFERENCIA = "idioma";

function definirIdioma(idioma: Idioma) {
  definirIdiomaDoApp(idioma);
  document.documentElement.lang = idioma === "en" ? "en" : "pt-BR";
}

const detectarIdioma = (): Idioma => (navigator.language.toLowerCase().startsWith("en") ? "en" : "pt");

interface ContextoDeIdioma {
  idioma: Idioma;
  trocar: (idioma: Idioma) => void;
}

const Contexto = createContext<ContextoDeIdioma>({ idioma: "pt", trocar: () => undefined });

/** Quem chama `usarIdioma()` é redesenhado quando o idioma muda, e as páginas abaixo dele também. */
export const usarIdioma = () => useContext(Contexto);

export function ProvedorDeIdioma({ children }: { children: ReactNode }) {
  const [idioma, setIdioma] = useState<Idioma>();

  useEffect(() => {
    void api
      .obterPreferencia<{ idioma: Idioma }>(CHAVE_DA_PREFERENCIA)
      .then((guardado) => guardado?.idioma ?? detectarIdioma())
      .catch(detectarIdioma)
      .then((escolhido) => {
        definirIdioma(escolhido);
        setIdioma(escolhido);
      });
  }, []);

  function trocar(novo: Idioma) {
    definirIdioma(novo);
    setIdioma(novo);
    void api.salvarPreferencia(CHAVE_DA_PREFERENCIA, { idioma: novo }).catch(() => undefined);
  }

  if (!idioma) return null;
  return <Contexto.Provider value={{ idioma, trocar }}>{children}</Contexto.Provider>;
}
