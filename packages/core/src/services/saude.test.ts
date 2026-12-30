import { beforeEach, describe, expect, it } from "vitest";
import { criarRepositoriosEmMemoria } from "../repositories/memoria";
import { FinancasService } from "./financas-service";

let servico: FinancasService;
let cartao: number;
let mercado: number;
let lazer: number;

const renda = (valorCentavos: number) =>
  servico.criarLancamentoFixo({ nome: "Salário", tipo: "renda", valorCentavos, mesInicio: "2026-01", mesFim: null, categoriaId: null });
const compra = (descricao: string, valorParcelaCentavos: number, primeiroMes: string, totalParcelas = 1, categoriaId: number | null = null) =>
  servico.cadastrarCompra({ contaId: cartao, categoriaId, descricao, valorParcelaCentavos, totalParcelas, primeiroMes });

beforeEach(() => {
  servico = new FinancasService(criarRepositoriosEmMemoria(), () => "2026-12-15");
  cartao = servico.criarConta({ nome: "Cartão Teste", diaVencimento: 10 }).id;
  mercado = servico.criarCategoria({ nome: "Mercado" }).id;
  lazer = servico.criarCategoria({ nome: "Lazer" }).id;
  servico.definirSaldoInicial({ mes: "2026-01", valorCentavos: 0 });
});

describe("saúde financeira", () => {
  it("calcula o quanto da renda está comprometido e o nível", () => {
    renda(400000);
    compra("Geladeira", 100000, "2026-12");
    const saude = servico.saudeFinanceira("2026-12");
    expect(saude).toMatchObject({ rendaCentavos: 400000, gastosCentavos: 100000, comprometidoPercentual: 25, taxaDePoupancaPercentual: 75, nivel: "saudavel" });
    expect(saude.tendencia).toHaveLength(6);
  });

  it("sobe o nível conforme a renda aperta e fica crítico no vermelho", () => {
    renda(100000);
    compra("TV", 75000, "2026-12");
    expect(servico.saudeFinanceira("2026-12").nivel).toBe("atencao");
    compra("Celular", 20000, "2026-12");
    expect(servico.saudeFinanceira("2026-12").nivel).toBe("critico");
    compra("Notebook", 50000, "2026-12");
    expect(servico.saudeFinanceira("2026-12")).toMatchObject({ nivel: "critico", taxaDePoupancaPercentual: -45 });
  });

  it("sem renda não há percentuais, e avisa as parcelas que terminam logo", () => {
    compra("Fogão", 5000, "2026-11", 2);
    const saude = servico.saudeFinanceira("2026-12");
    expect(saude.comprometidoPercentual).toBeNull();
    expect(saude.parcelasQueTerminamLogo).toEqual([{ descricao: "Fogão", ultimoMes: "2026-12", valorParcelaCentavos: 5000 }]);
  });
});

describe("agravantes", () => {
  it("mostra o que passou da média dos 3 meses anteriores", () => {
    for (const mes of ["2026-09", "2026-10", "2026-11"]) compra(`Mercado ${mes}`, 30000, mes, 1, mercado);
    compra("Mercado do mês", 30000, "2026-12", 1, mercado);
    compra("Show", 45000, "2026-12", 1, lazer);
    const resultado = servico.agravantes("2026-12");
    expect(resultado).toMatchObject({ totalCentavos: 75000, mediaCentavos: 30000, diferencaCentavos: 45000 });
    expect(resultado.categorias).toEqual([{ nome: "Lazer", valorCentavos: 45000, mediaCentavos: 0, diferencaCentavos: 45000 }]);
    expect(resultado.cartoes[0]).toMatchObject({ nome: "Cartão Teste", diferencaCentavos: 45000 });
    expect(resultado.novidades[0]).toEqual({ descricao: "Show", valorCentavos: 45000 });
    expect(resultado.maioresParcelas[0]).toMatchObject({ descricao: "Show", conta: "Cartão Teste" });
  });

  it("não lista nada quando o mês está dentro do costume", () => {
    for (const mes of ["2026-09", "2026-10", "2026-11", "2026-12"]) compra(`Plano ${mes}`, 20000, mes);
    const resultado = servico.agravantes("2026-12");
    expect(resultado.diferencaCentavos).toBe(0);
    expect(resultado.categorias).toEqual([]);
  });
});

describe("orçamento por categoria", () => {
  it("compara o gasto do mês com o limite e marca o nível", () => {
    compra("Supermercado", 25000, "2026-12", 1, mercado);
    compra("Show", 8500, "2026-12", 1, lazer);
    servico.definirOrcamento(mercado, 50000);
    servico.definirOrcamento(lazer, 10000);
    expect(servico.statusDosOrcamentos("2026-12")).toEqual([
      { categoriaId: lazer, nome: "Lazer", limiteCentavos: 10000, gastoCentavos: 8500, percentual: 85, restanteCentavos: 1500, nivel: "perto" },
      { categoriaId: mercado, nome: "Mercado", limiteCentavos: 50000, gastoCentavos: 25000, percentual: 50, restanteCentavos: 25000, nivel: "ok" },
    ]);
    compra("Cinema", 3000, "2026-12", 1, lazer);
    expect(servico.statusDosOrcamentos("2026-12")[0]).toMatchObject({ nome: "Lazer", percentual: 115, nivel: "estourado", restanteCentavos: -1500 });
  });

  it("tira o limite com null, recusa categoria inexistente e ignora categoria sem limite", () => {
    servico.definirOrcamento(lazer, 10000);
    expect(servico.definirOrcamento(lazer, null)).toEqual({});
    expect(servico.statusDosOrcamentos("2026-12")).toEqual([]);
    expect(() => servico.definirOrcamento(999, 100)).toThrow("Categoria não encontrada");
  });
});
