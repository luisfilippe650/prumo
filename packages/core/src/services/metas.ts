import { diferencaEmMeses, type Mes } from "../dominio/mes";
import type { Centavos, Meta } from "../dominio/tipos";

export interface MetaComProgresso extends Meta {
  faltaCentavos: Centavos;
  /** De 0 a 100, arredondado para baixo: só mostra 100 quando a meta está completa. */
  percentual: number;
  concluida: boolean;
  /** Meses até o prazo contando o atual; 0 se o prazo já passou. */
  mesesRestantes: number;
  /** Quanto guardar por mês, a partir de agora, para chegar no prazo. */
  guardarPorMesCentavos: Centavos;
  prazoPassou: boolean;
}

export function progressoDaMeta(meta: Meta, mesAtual: Mes): MetaComProgresso {
  const faltaCentavos = Math.max(0, meta.valorAlvoCentavos - meta.guardadoCentavos);
  const concluida = faltaCentavos === 0;
  const mesesRestantes = Math.max(0, diferencaEmMeses(mesAtual, meta.prazo) + 1);
  return {
    ...meta,
    faltaCentavos,
    percentual: Math.min(100, Math.floor((meta.guardadoCentavos * 100) / meta.valorAlvoCentavos)),
    concluida,
    mesesRestantes,
    guardarPorMesCentavos: concluida || mesesRestantes === 0 ? 0 : Math.ceil(faltaCentavos / mesesRestantes),
    prazoPassou: !concluida && mesesRestantes === 0,
  };
}
