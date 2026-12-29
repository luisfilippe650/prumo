import type { ResumoMes } from "@financas/core";
import { describe, expect, it } from "vitest";
import { calcularImpacto } from "./impacto";

const mes = (mes: string, sobra: number, acumulado: number): ResumoMes =>
  ({ mes, sobra, acumulado, rendas: 0, recebiveis: 0, recebiveisAtrasados: 0, faturas: 0, gastosFixos: 0 });

describe("calcularImpacto", () => {
  it("compara a sobra do primeiro mês e o acumulado do último", () => {
    const impacto = calcularImpacto({
      atual: [mes("2027-01", 1000, 1000), mes("2027-02", 1000, 2000)],
      simulada: [mes("2027-01", 600, 600), mes("2027-02", 600, 1200)],
      diferencaNoAcumuladoFinal: -800,
    });
    expect(impacto).toEqual({
      mesDaSobra: "2027-01", sobraAntes: 1000, sobraDepois: 600,
      mesDoAcumulado: "2027-02", acumuladoAntes: 2000, acumuladoDepois: 1200,
    });
  });
});
