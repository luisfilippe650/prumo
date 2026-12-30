import { somarMeses, type Mes } from "@financas/core";

/** "Estou na parcela 3" vira o mês em que a parcela 1 caiu. */
export function primeiroMesDaCompra(mesAtual: Mes, parcelaAtual: number): Mes {
  return somarMeses(mesAtual, -(parcelaAtual - 1));
}
