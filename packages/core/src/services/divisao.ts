import type { Centavos } from "../dominio/tipos";

export interface ParcelaDividida {
  minha: Centavos;
  outraPessoa: Centavos;
}

/** O centavo que sobra fica comigo: 37499 vira 18750 para mim e 18749 para a outra pessoa. */
export function dividirParcela(valorCentavos: Centavos): ParcelaDividida {
  const outraPessoa = Math.floor(valorCentavos / 2);
  return { minha: valorCentavos - outraPessoa, outraPessoa };
}
