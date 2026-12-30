import { beforeEach, describe, expect, it } from "vitest";
import { criarRepositoriosEmMemoria } from "../repositories/memoria";
import { FinancasService } from "./financas-service";

let servico: FinancasService;
let cartao: number;
let outro: number;
let mercado: number;
let lazer: number;

const renda = (valorCentavos: number) =>
  servico.criarLancamentoFixo({ nome: "Salário", tipo: "renda", valorCentavos, mesInicio: "2026-01", mesFim: null, categoriaId: null });
const fixo = (nome: string, valorCentavos: number) =>
  servico.criarLancamentoFixo({ nome, tipo: "gasto", valorCentavos, mesInicio: "2026-01", mesFim: null, categoriaId: null });
const compra = (descricao: string, valorParcelaCentavos: number, primeiroMes = "2026-12", totalParcelas = 1, categoriaId: number | null = null, contaId = cartao) =>
  servico.cadastrarCompra({ contaId, categoriaId, descricao, valorParcelaCentavos, totalParcelas, primeiroMes });
const codigos = (mes = "2026-12") => servico.sugestoes(mes).map((s) => s.codigo);

beforeEach(() => {
  servico = new FinancasService(criarRepositoriosEmMemoria(), () => "2026-12-15");
  cartao = servico.criarConta({ nome: "Cartão Roxo", diaVencimento: 10 }).id;
  outro = servico.criarConta({ nome: "Cartão Azul", diaVencimento: 20 }).id;
  mercado = servico.criarCategoria({ nome: "Mercado" }).id;
  lazer = servico.criarCategoria({ nome: "Lazer" }).id;
  servico.definirSaldoInicial({ mes: "2026-01", valorCentavos: 5_000_000 });
});

describe("sugestões", () => {
  it("mês tranquilo recebe só o elogio", () => {
    renda(500000);
    fixo("Aluguel", 80000);
    expect(codigos()).toEqual(["tudo_certo"]);
  });

  it("detecta parcelamentos demais e diz quantas compras e quanto pesam", () => {
    renda(400000);
    compra("TV", 70000, "2026-12", 10);
    compra("Sofá", 60000, "2026-12", 6);
    const parcelamento = servico.sugestoes("2026-12").find((s) => s.codigo === "muito_parcelamento");
    expect(parcelamento).toMatchObject({ tipo: "alerta", gravidade: 2, dados: { percentual: 33, quantidade: 2, valorCentavos: 130000 } });
    expect(parcelamento!.mensagem).toContain("Evite parcelar");
  });

  it("mês no vermelho vem primeiro, com o tamanho do buraco", () => {
    renda(100000);
    compra("Notebook", 150000);
    const [primeira] = servico.sugestoes("2026-12");
    expect(primeira).toMatchObject({ codigo: "no_vermelho", gravidade: 3, dados: { excessoCentavos: 50000 } });
  });

  it("aponta a categoria e o cartão que dominam o mês", () => {
    renda(1_000_000);
    compra("Supermercado", 50000, "2026-12", 1, mercado);
    compra("Show", 20000, "2026-12", 1, lazer, outro);
    const resultado = servico.sugestoes("2026-12");
    expect(resultado.find((s) => s.codigo === "categoria_concentra")?.dados).toMatchObject({ categoria: "Mercado", percentual: 71 });
    expect(resultado.find((s) => s.codigo === "cartao_concentra")?.dados).toMatchObject({ cartao: "Cartão Roxo", percentual: 71 });
  });

  it("avisa gasto fixo alto e mês acima da média, citando o que mais puxou", () => {
    renda(400000);
    fixo("Aluguel", 220000);
    for (const mes of ["2026-09", "2026-10", "2026-11"]) compra(`Mercado ${mes}`, 20000, mes, 1, mercado);
    compra("Viagem", 120000, "2026-12", 1, lazer);
    const resultado = servico.sugestoes("2026-12");
    expect(resultado.find((s) => s.codigo === "gasto_fixo_alto")?.dados).toMatchObject({ percentual: 55 });
    expect(resultado.find((s) => s.codigo === "mes_acima_da_media")?.dados).toMatchObject({ principal: "Lazer" });
  });

  it("avisa reserva baixa e parcelas que terminam logo (positivo)", () => {
    servico.definirSaldoInicial({ mes: "2026-01", valorCentavos: 0 });
    renda(300000);
    fixo("Aluguel", 150000);
    compra("Fogão", 10000, "2026-11", 2);
    const resultado = servico.sugestoes("2026-12");
    expect(resultado.map((s) => s.codigo)).toContain("parcelas_terminando");
    expect(resultado.find((s) => s.codigo === "parcelas_terminando")).toMatchObject({ tipo: "positivo", gravidade: 0 });
  });

  it("sem renda cadastrada não inventa percentuais", () => {
    compra("Fogão", 10000);
    const lista = codigos();
    expect(lista).not.toContain("muito_parcelamento");
    expect(lista).not.toContain("tudo_certo");
  });
});
