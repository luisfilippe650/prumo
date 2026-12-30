import { describe, expect, it } from "vitest";
import { diasRestantesNoMes, livrePorDia } from "./painel";

describe("gasto livre por dia", () => {
  it("conta hoje e os dias até o fim do mês", () => {
    expect(diasRestantesNoMes(new Date(2026, 11, 29))).toBe(3);
    expect(diasRestantesNoMes(new Date(2026, 11, 31))).toBe(1);
    expect(diasRestantesNoMes(new Date(2028, 1, 1))).toBe(29);
  });

  it("divide a sobra pelos dias que faltam, arredondando para baixo", () => {
    expect(livrePorDia(30001, new Date(2026, 11, 29))).toBe(10000);
  });

  it("não devolve valor negativo quando não sobra nada", () => {
    expect(livrePorDia(-500, new Date(2026, 11, 1))).toBe(0);
    expect(livrePorDia(0, new Date(2026, 11, 1))).toBe(0);
  });
});
