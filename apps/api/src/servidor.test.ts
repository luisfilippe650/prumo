import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { criarRepositoriosEmMemoria } from "@financas/core/memoria";
import { FinancasService } from "@financas/core";
import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { criarServidor } from "./servidor";

const TOKEN = "token-de-teste";
const autorizado = { authorization: `Bearer ${TOKEN}` };
let app: FastifyInstance;

beforeEach(async () => {
  const servico = new FinancasService(criarRepositoriosEmMemoria(), () => "2026-12-15");
  app = criarServidor({ servico, token: TOKEN });
  await app.ready();
  await app.inject({ method: "PUT", url: "/saldo-inicial", headers: autorizado, payload: { mes: "2026-12", valorCentavos: 0 } });
  await app.inject({ method: "POST", url: "/contas", headers: autorizado, payload: { nome: "Cartão", diaVencimento: 10 } });
  await app.inject({ method: "POST", url: "/lancamentos-fixos", headers: autorizado, payload: { nome: "Salário", tipo: "renda", valorCentavos: 300000, mesInicio: "2026-12" } });
});
afterEach(() => app.close());

const requisitar = (method: "GET" | "POST" | "PUT" | "DELETE", url: string, payload?: object) =>
  app.inject({ method, url, headers: autorizado, payload });

describe("autenticação", () => {
  it("recusa sem token e com token errado", async () => {
    expect((await app.inject({ method: "GET", url: "/contas" })).statusCode).toBe(401);
    const errado = await app.inject({ method: "GET", url: "/contas", headers: { authorization: "Bearer outro" } });
    expect(errado.statusCode).toBe(401);
    expect(errado.json().erro.codigo).toBe("nao_autorizado");
  });
});

describe("cadastrar compra e ver o efeito em /projecao", () => {
  it("cadastra e a projeção reflete as parcelas", async () => {
    const compra = await requisitar("POST", "/compras", { contaId: 1, descricao: "TV", valorParcelaCentavos: 50000, totalParcelas: 2, primeiroMes: "2026-12" });
    expect(compra.statusCode).toBe(201);

    const projecao = (await requisitar("GET", "/projecao?quantidade=3")).json();
    expect(projecao.map((m: { sobra: number }) => m.sobra)).toEqual([250000, 250000, 300000]);
    expect(projecao[2].acumulado).toBe(800000);
  });

  it("resumo do mês, parcelas e simulação", async () => {
    await requisitar("POST", "/compras", { contaId: 1, descricao: "TV", valorParcelaCentavos: 50000, totalParcelas: 2, primeiroMes: "2026-12" });
    expect((await requisitar("GET", "/resumo/2026-12")).json()).toMatchObject({ faturas: 50000, sobra: 250000 });
    expect((await requisitar("GET", "/compras")).json()[0]).toMatchObject({ ultimoMes: "2027-01", conta: "Cartão" });

    const simulacao = await requisitar("POST", "/simulacoes", { quantidade: 2, mudanca: { tipo: "valor_fixo", lancamentoId: 1, valorCentavos: 400000 } });
    expect(simulacao.json().diferencaNoAcumuladoFinal).toBe(200000);
    expect((await requisitar("GET", "/projecao?quantidade=1")).json()[0].rendas).toBe(300000);
  });

  it("simula compra dividida e informa a conta em /compras", async () => {
    const compra = { contaId: 1, descricao: "TV", valorParcelaCentavos: 20000, totalParcelas: 2, primeiroMes: "2027-01" };
    const simulacao = await requisitar("POST", "/simulacoes", { quantidade: 2, mesInicial: "2027-01", mudanca: { tipo: "nova_compra", compra, divisao: { pessoa: "Ana" } } });
    expect(simulacao.json().diferencaNoAcumuladoFinal).toBe(-20000);

    await requisitar("POST", "/compras", compra);
    expect((await requisitar("GET", "/compras")).json()[0].contaId).toBe(1);
  });

  it("registra pagamento", async () => {
    await requisitar("POST", "/compras", { contaId: 1, descricao: "TV", valorParcelaCentavos: 50000, totalParcelas: 2, primeiroMes: "2026-12" });
    const pagamento = await requisitar("POST", "/pagamentos", { origem: "compra", origemId: 1, mes: "2026-12" });
    expect(pagamento.statusCode).toBe(201);
    expect(pagamento.json()).toMatchObject({ valorCentavos: 50000, data: "2026-12-15" });
  });
});

describe("categorias", () => {
  it("cria, usa na compra, mostra em /compras e protege contra apagar em uso", async () => {
    const criada = await requisitar("POST", "/categorias", { nome: "Moradia" });
    expect(criada.statusCode).toBe(201);
    await requisitar("POST", "/compras", { contaId: 1, categoriaId: 1, descricao: "Sofá", valorParcelaCentavos: 1000, totalParcelas: 2, primeiroMes: "2026-12" });

    expect((await requisitar("GET", "/compras")).json()[0].categoria).toBe("Moradia");
    expect((await requisitar("GET", "/categorias")).json()).toEqual([{ id: 1, nome: "Moradia" }]);
    expect((await requisitar("DELETE", "/categorias/1")).statusCode).toBe(422);
    expect((await requisitar("POST", "/categorias", { nome: "moradia" })).statusCode).toBe(422);
  });
});

describe("preferências de tela", () => {
  it("guarda e devolve; sem nada guardado devolve null; recusa chave inválida", async () => {
    expect((await requisitar("GET", "/preferencias/compras.tabela")).json()).toBeNull();
    expect((await requisitar("PUT", "/preferencias/compras.tabela", { colunas: ["compra"], filtro: "café" })).statusCode).toBe(204);
    expect((await requisitar("GET", "/preferencias/compras.tabela")).json()).toEqual({ colunas: ["compra"], filtro: "café" });
    expect((await requisitar("PUT", "/preferencias/Chave%20Ruim", {})).statusCode).toBe(400);
  });
});

describe("faturas por cartão", () => {
  it("devolve a fatura de cada conta no mês", async () => {
    await requisitar("POST", "/compras", { contaId: 1, categoriaId: null, descricao: "TV", valorParcelaCentavos: 9000, totalParcelas: 2, primeiroMes: "2026-12" });
    const resposta = await requisitar("GET", "/faturas-por-conta/2026-12");
    expect(resposta.statusCode).toBe(200);
    expect(resposta.json()[0]).toMatchObject({ contaId: 1, faturaCentavos: 9000, pendenteCentavos: 9000, quantidadeDeCompras: 1 });
    expect((await requisitar("GET", "/faturas-por-conta/2026-13")).statusCode).toBe(400);
  });
});

describe("metas", () => {
  it("cria, soma o que foi guardado, valida e apaga", async () => {
    const criada = await requisitar("POST", "/metas", { nome: "Viagem", valorAlvoCentavos: 100000, prazo: "2027-03" });
    expect(criada.statusCode).toBe(201);
    expect(criada.json()).toMatchObject({ id: 1, percentual: 0, faltaCentavos: 100000 });

    const guardou = await requisitar("POST", "/metas/1/guardar", { valorCentavos: 30000 });
    expect(guardou.statusCode).toBe(200);
    expect(guardou.json()).toMatchObject({ guardadoCentavos: 30000, percentual: 30 });

    expect((await requisitar("POST", "/metas/1/guardar", { valorCentavos: -5 })).statusCode).toBe(400);
    expect((await requisitar("POST", "/metas/99/guardar", { valorCentavos: 5 })).statusCode).toBe(404);
    expect((await requisitar("DELETE", "/metas/1")).statusCode).toBe(204);
    expect((await requisitar("GET", "/metas")).json()).toEqual([]);
  });
});

describe("gastos por categoria", () => {
  it("soma parcelas e gastos fixos por categoria, do maior para o menor", async () => {
    await requisitar("POST", "/categorias", { nome: "Lazer" });
    await requisitar("POST", "/categorias", { nome: "Moradia" });
    await requisitar("POST", "/compras", { contaId: 1, categoriaId: 1, descricao: "Cinema", valorParcelaCentavos: 8000, totalParcelas: 1, primeiroMes: "2026-12" });
    await requisitar("POST", "/lancamentos-fixos", { nome: "Aluguel", tipo: "gasto", valorCentavos: 100000, mesInicio: "2026-12", categoriaId: 2 });

    expect((await requisitar("GET", "/saude/2026-12")).json()).toMatchObject({ mes: "2026-12" });
    expect((await requisitar("GET", "/agravantes/2026-12")).json()).toMatchObject({ mes: "2026-12" });
    expect(Array.isArray((await requisitar("GET", "/sugestoes/2026-12")).json())).toBe(true);
    const resposta = (await requisitar("GET", "/gastos-por-categoria/2026-12")).json();
    expect(resposta).toEqual([
      { categoriaId: 2, nome: "Moradia", valorCentavos: 100000 },
      { categoriaId: 1, nome: "Lazer", valorCentavos: 8000 },
    ]);
  });
});

describe("erros padronizados", () => {
  it("entrada inválida vira 400 com detalhes", async () => {
    const resposta = await requisitar("POST", "/compras", { contaId: 1, descricao: "", valorParcelaCentavos: 12.5 });
    expect(resposta.statusCode).toBe(400);
    expect(resposta.json().erro).toMatchObject({ codigo: "validacao", mensagem: "Dados inválidos" });
    expect(resposta.json().erro.detalhes.length).toBeGreaterThan(0);
  });

  it("não encontrado vira 404 e regra de negócio vira 422", async () => {
    const naoExiste = await requisitar("POST", "/compras", { contaId: 99, descricao: "X", valorParcelaCentavos: 100, totalParcelas: 1, primeiroMes: "2026-12" });
    expect(naoExiste.statusCode).toBe(404);
    expect(naoExiste.json().erro.codigo).toBe("nao_encontrado");

    await requisitar("POST", "/compras", { contaId: 1, descricao: "X", valorParcelaCentavos: 100, totalParcelas: 1, primeiroMes: "2026-12" });
    const contaComCompra = await requisitar("DELETE", "/contas/1");
    expect(contaComCompra.statusCode).toBe(422);
  });

  it("mês na URL inválido e rota inexistente", async () => {
    expect((await requisitar("GET", "/resumo/dezembro")).statusCode).toBe(400);
    const inexistente = await requisitar("GET", "/nada");
    expect(inexistente.statusCode).toBe(404);
    expect(inexistente.json().erro.codigo).toBe("nao_encontrado");
  });

  it("JSON malformado vira 400 no mesmo formato", async () => {
    const resposta = await app.inject({ method: "POST", url: "/compras", headers: { ...autorizado, "content-type": "application/json" }, payload: "{ruim" });
    expect(resposta.statusCode).toBe(400);
    expect(resposta.json().erro.codigo).toBe("requisicao_invalida");
  });
});

describe("tela servida pela API", () => {
  it("entrega a tela sem token, mas os dados continuam protegidos", async () => {
    const pasta = mkdtempSync(join(tmpdir(), "tela-"));
    writeFileSync(join(pasta, "index.html"), "<h1>tela</h1>");
    const servidor = criarServidor({ servico: new FinancasService(criarRepositoriosEmMemoria(), () => "2026-12-15"), token: TOKEN, pastaDaTela: pasta });
    try {
      const tela = await servidor.inject({ method: "GET", url: "/" });
      expect(tela.statusCode).toBe(200);
      expect(tela.body).toContain("tela");
      expect((await servidor.inject({ method: "GET", url: "/contas" })).statusCode).toBe(401);
    } finally {
      await servidor.close();
      rmSync(pasta, { recursive: true, force: true });
    }
  });
});

describe("orçamentos", () => {
  it("define o limite de uma categoria e mostra o status do mês", async () => {
    await requisitar("POST", "/categorias", { nome: "Lazer" });
    await requisitar("POST", "/compras", { contaId: 1, categoriaId: 1, descricao: "Cinema", valorParcelaCentavos: 8000, totalParcelas: 1, primeiroMes: "2026-12" });
    expect((await requisitar("PUT", "/categorias/1/orcamento", { valorCentavos: 10000 })).statusCode).toBe(200);
    expect((await requisitar("GET", "/orcamentos")).json()).toEqual({ "1": 10000 });
    expect((await requisitar("GET", "/orcamentos/2026-12")).json()).toEqual([
      { categoriaId: 1, nome: "Lazer", limiteCentavos: 10000, gastoCentavos: 8000, percentual: 80, restanteCentavos: 2000, nivel: "perto" },
    ]);
    expect((await requisitar("PUT", "/categorias/1/orcamento", { valorCentavos: -5 })).statusCode).toBe(400);
    expect((await requisitar("PUT", "/categorias/99/orcamento", { valorCentavos: 100 })).statusCode).toBe(404);
  });
});
