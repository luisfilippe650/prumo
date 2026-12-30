import { describe, expect, it } from "vitest";
import { primeiroMesDaCompra } from "./primeira-abertura";

describe("primeiroMesDaCompra", () => {
  it("na parcela 1 o primeiro mês é o atual", () => {
    expect(primeiroMesDaCompra("2026-12", 1)).toBe("2026-12");
  });

  it("volta os meses certos, inclusive virando o ano", () => {
    expect(primeiroMesDaCompra("2026-12", 3)).toBe("2026-10");
    expect(primeiroMesDaCompra("2027-02", 4)).toBe("2026-11");
  });
});
