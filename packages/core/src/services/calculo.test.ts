import { describe, expect, it } from "vitest";
import { diferencaEmMeses, somarMeses } from "../dominio/mes";
import type { Compra, DadosFinanceiros, Parcelado } from "../dominio/tipos";
import { dividirParcela } from "./divisao";
import { mesDaUltimaParcela, numeroDaParcela, parcelasRestantes } from "./parcelas";
import { projetar, resumoDoMes } from "./projecao";
import { simular } from "./simulacao";

const compraEmTresParcelas: Parcelado = { valorParcelaCentavos: 30000, totalParcelas: 3, primeiroMes: "2026-12" };

const dados: DadosFinanceiros = {
  saldoInicial: { mes: "2026-12", valorCentavos: 100000 },
  lancamentosFixos: [
    { id: 1, nome: "Salário", tipo: "renda", valorCentavos: 500000, mesInicio: "2026-01", mesFim: null, categoriaId: null },
    { id: 2, nome: "Aluguel", tipo: "gasto", valorCentavos: 150000, mesInicio: "2026-01", mesFim: null, categoriaId: null },
  ],
  compras: [{ id: 1, contaId: 1, categoriaId: null, descricao: "Notebook", ...compraEmTresParcelas }],
  recebiveis: [
    { id: 1, pessoa: "Ana", descricao: "Notebook", valorParcelaCentavos: 10000, totalParcelas: 2, primeiroMes: "2027-01", compraId: 1 },
  ],
  pagamentos: [],
};

describe("meses", () => {
  it("vira o ano ao somar meses", () => {
    expect(somarMeses("2026-12", 1)).toBe("2027-01");
    expect(somarMeses("2027-01", -1)).toBe("2026-12");
  });

  it("calcula a diferença entre meses de anos diferentes", () => {
    expect(diferencaEmMeses("2026-11", "2027-02")).toBe(3);
  });
});

describe("parcelas", () => {
  it("a parcela n cai em primeiroMes + (n - 1), inclusive na virada de ano", () => {
    expect(numeroDaParcela(compraEmTresParcelas, "2026-12")).toBe(1);
    expect(numeroDaParcela(compraEmTresParcelas, "2027-01")).toBe(2);
    expect(numeroDaParcela(compraEmTresParcelas, "2027-02")).toBe(3);
  });

  it("não há parcela antes do início nem depois da última", () => {
    expect(numeroDaParcela(compraEmTresParcelas, "2026-11")).toBeNull();
    expect(numeroDaParcela(compraEmTresParcelas, "2027-03")).toBeNull();
  });

  it("informa o mês da última parcela e quantas faltam", () => {
    expect(mesDaUltimaParcela(compraEmTresParcelas)).toBe("2027-02");
    expect(parcelasRestantes(compraEmTresParcelas, "2027-02")).toBe(1);
    expect(parcelasRestantes(compraEmTresParcelas, "2027-03")).toBe(0);
    expect(parcelasRestantes(compraEmTresParcelas, "2026-10")).toBe(3);
  });
});

describe("divisão com outra pessoa", () => {
  it("divide valor par igualmente", () => {
    expect(dividirParcela(10000)).toEqual({ minha: 5000, outraPessoa: 5000 });
  });

  it("o centavo ímpar fica comigo", () => {
    expect(dividirParcela(37499)).toEqual({ minha: 18750, outraPessoa: 18749 });
  });
});

describe("projeção (conferida à mão)", () => {
  const projecao = projetar(dados, "2026-12", 4, "2026-12");

  it("dezembro: só a primeira parcela e os fixos", () => {
    expect(projecao[0]).toMatchObject({ rendas: 500000, faturas: 30000, gastosFixos: 150000, sobra: 320000, acumulado: 420000 });
  });

  it("janeiro e fevereiro: recebível entra e acumulado soma", () => {
    expect(projecao[1]).toMatchObject({ recebiveis: 10000, sobra: 330000, acumulado: 750000 });
    expect(projecao[2]).toMatchObject({ recebiveis: 10000, sobra: 330000, acumulado: 1080000 });
  });

  it("março: acabaram a compra e o recebível", () => {
    expect(projecao[3]).toMatchObject({ faturas: 0, recebiveis: 0, sobra: 350000, acumulado: 1430000 });
  });

  it("recebível atrasado fica fora da sobra e aparece como rombo", () => {
    const resumo = resumoDoMes(dados, "2027-01", "2027-02");
    expect(resumo.recebiveis).toBe(0);
    expect(resumo.recebiveisAtrasados).toBe(10000);
    expect(resumo.sobra).toBe(320000);
  });

  it("recebível atrasado volta para a sobra quando é pago", () => {
    const pago = { ...dados, pagamentos: [{ id: 1, origem: "recebivel" as const, origemId: 1, mes: "2027-01", valorCentavos: 10000, data: "2027-02-03" }] };
    const resumo = resumoDoMes(pago, "2027-01", "2027-02");
    expect(resumo.recebiveis).toBe(10000);
    expect(resumo.recebiveisAtrasados).toBe(0);
  });

  it("lançamento fixo respeita mês de fim", () => {
    const comFim = { ...dados, lancamentosFixos: [{ ...dados.lancamentosFixos[1], mesFim: "2026-12" }] };
    expect(resumoDoMes(comFim, "2027-01", "2026-12").gastosFixos).toBe(0);
  });

  it("meses antes do saldo inicial mostram só o saldo", () => {
    expect(resumoDoMes(dados, "2026-11", "2026-12").acumulado).toBe(100000);
  });
});

describe("simulação", () => {
  it("troca um valor em memória e não altera os dados originais", () => {
    const antes = JSON.stringify(dados);
    const resultado = simular(dados, { tipo: "valor_fixo", lancamentoId: 2, valorCentavos: 100000 }, "2026-12", 4, "2026-12");
    expect(resultado.diferencaNoAcumuladoFinal).toBe(200000);
    expect(JSON.stringify(dados)).toBe(antes);
  });

  it("simula uma nova compra", () => {
    const compra: Omit<Compra, "id"> = { contaId: 1, categoriaId: null, descricao: "TV", valorParcelaCentavos: 20000, totalParcelas: 2, primeiroMes: "2027-01" };
    const resultado = simular(dados, { tipo: "nova_compra", compra }, "2026-12", 4, "2026-12");
    expect(resultado.diferencaNoAcumuladoFinal).toBe(-40000);
  });
});

describe("simulação de compra dividida", () => {
  it("a parte da outra pessoa volta como recebível e reduz o impacto", () => {
    const compra: Omit<Compra, "id"> = { contaId: 1, categoriaId: null, descricao: "TV", valorParcelaCentavos: 20001, totalParcelas: 2, primeiroMes: "2027-01" };
    const semDivisao = simular(dados, { tipo: "nova_compra", compra }, "2027-01", 2, "2026-12");
    const comDivisao = simular(dados, { tipo: "nova_compra", compra, divisao: { pessoa: "Ana" } }, "2027-01", 2, "2026-12");
    expect(semDivisao.diferencaNoAcumuladoFinal).toBe(-40002);
    expect(comDivisao.diferencaNoAcumuladoFinal).toBe(-20002); // fico com 10001 por parcela; Ana devolve 10000
  });
});
