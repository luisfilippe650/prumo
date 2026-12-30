import type { Centavos, Mes, Simulacao } from "@financas/core";

export interface Impacto {
  mesDaSobra: Mes;
  sobraAntes: Centavos;
  sobraDepois: Centavos;
  mesDoAcumulado: Mes;
  acumuladoAntes: Centavos;
  acumuladoDepois: Centavos;
}

/** Resume uma simulação em dois números que a pessoa entende: a sobra do primeiro mês e o acumulado no fim do período. */
export function calcularImpacto({ atual, simulada }: Simulacao): Impacto {
  const primeiro = 0;
  const ultimo = atual.length - 1;
  return {
    mesDaSobra: atual[primeiro].mes,
    sobraAntes: atual[primeiro].sobra,
    sobraDepois: simulada[primeiro].sobra,
    mesDoAcumulado: atual[ultimo].mes,
    acumuladoAntes: atual[ultimo].acumulado,
    acumuladoDepois: simulada[ultimo].acumulado,
  };
}
