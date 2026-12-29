import { describe, expect, it } from "vitest";
import { formatarMes, reaisParaCentavos } from "./formatacao";

describe("reaisParaCentavos", () => {
  it("converte sem erro de arredondamento", () => {
    expect(reaisParaCentavos("59,90")).toBe(5990);
    expect(reaisParaCentavos("59,9")).toBe(5990);
    expect(reaisParaCentavos("0,29")).toBe(29);
    expect(reaisParaCentavos("1.234,56")).toBe(123456);
    expect(reaisParaCentavos("100")).toBe(10000);
  });

  it("recusa o que não é valor", () => {
    expect(reaisParaCentavos("")).toBeNull();
    expect(reaisParaCentavos("abc")).toBeNull();
    expect(reaisParaCentavos("1,234")).toBeNull();
    expect(reaisParaCentavos("-5")).toBeNull();
  });
});

describe("formatarMes", () => {
  it("mostra mês abreviado e ano", () => {
    expect(formatarMes("2026-12")).toBe("dez/2026");
    expect(formatarMes("2027-01")).toBe("jan/2027");
  });
});
