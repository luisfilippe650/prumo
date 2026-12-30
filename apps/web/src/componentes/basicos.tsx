import type { ReactNode } from "react";
import { t } from "../i18n";

export function Titulo({ children, acao }: { children: ReactNode; acao?: ReactNode }) {
  return (
    <div className="titulo">
      <h1>{children}</h1>
      {acao}
    </div>
  );
}

export function Aviso({ tipo = "erro", children }: { tipo?: "erro" | "atencao"; children: ReactNode }) {
  return <div className={`aviso aviso-${tipo}`}>{children}</div>;
}

export function Vazio({ children }: { children: ReactNode }) {
  return <p className="vazio">{children}</p>;
}

export function Campo({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <label className="campo">
      <span>{rotulo}</span>
      {children}
    </label>
  );
}

/** Mostra o conteúdo de uma página enquanto carrega ou quando a API falha. */
export function Carregamento({ carregando, erro, children }: { carregando: boolean; erro?: string; children: ReactNode }) {
  if (erro) return <Aviso>{erro}</Aviso>;
  if (carregando) return <p className="vazio">{t("Carregando…")}</p>;
  return <>{children}</>;
}
