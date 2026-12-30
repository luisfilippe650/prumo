import { describe, expect, it } from "vitest";
import { avaliarCompra, parcelaDoTotal } from "./avaliacao-de-compra";
import type { ResumoMes } from "./projecao";
import type { Simulacao } from "./simulacao";

const mes = (m: string, sobra: number, rendas = 500000): ResumoMes => ({ mes: m, rendas, recebiveis: 0, recebiveisAtrasados: 0, faturas: 0, gastosFixos: 0, sobra, acumulado: 0 });
const simulacao = (antes: number[], depois: number[]): Simulacao => ({
  atual: antes.map((s, i) => mes(`2027-0${i + 1}`, s)),
  simulada: depois.map((s, i) => mes(`2027-0${i + 1}`, s)),
  diferencaNoAcumuladoFinal: 0,
});

describe("avaliarCompra", () => {
  it("diz sim quando a compra cabe com folga", () => {
    const r = avaliarCompra(simulacao([200000, 200000], [180000, 180000]));
    expect(r.veredito).toBe("sim");
    expect(r.piorMes).toBe("2027-01");
  });

  it("diz apertado quando a sobra cai abaixo de 10% da renda", () => {
    expect(avaliarCompra(simulacao([100000, 100000], [30000, 100000])).veredito).toBe("apertado");
  });

  it("diz não e aponta os meses que viram vermelho", () => {
    const r = avaliarCompra(simulacao([50000, 50000, 50000], [-10000, -10000, 50000]));
    expect(r.veredito).toBe("nao");
    expect(r.mesesQueFicamNoVermelho).toEqual(["2027-01", "2027-02"]);
    expect(r.sobraNoPiorMes).toBe(-10000);
  });

  it("não culpa a compra por um mês que já estava no vermelho", () => {
    const r = avaliarCompra(simulacao([-5000, 200000], [-6000, 190000]));
    expect(r.mesesQueFicamNoVermelho).toEqual([]);
    expect(r.veredito).toBe("apertado");
  });

  it("diz sim quando a compra não mexe em nenhum mês", () => {
    expect(avaliarCompra(simulacao([1000], [1000])).piorMes).toBeNull();
  });
});

describe("parcelaDoTotal", () => {
  it("arredonda para cima", () => {
    expect(parcelaDoTotal(10000, 3)).toBe(3334);
    expect(parcelaDoTotal(9000, 3)).toBe(3000);
  });
});
