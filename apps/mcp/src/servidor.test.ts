import { FinancasService, popularDadosFicticios } from "@financas/core";
import { criarRepositoriosEmMemoria } from "@financas/core/memoria";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { beforeEach, describe, expect, it } from "vitest";
import { criarServidorMcp } from "./servidor";

let servico: FinancasService;
let cliente: Client;

beforeEach(async () => {
  servico = new FinancasService(criarRepositoriosEmMemoria(), () => "2026-03-10");
  popularDadosFicticios(servico, "2026-03");
  const [ladoDoCliente, ladoDoServidor] = InMemoryTransport.createLinkedPair();
  await criarServidorMcp(servico).connect(ladoDoServidor);
  cliente = new Client({ name: "teste", version: "0" });
  await cliente.connect(ladoDoCliente);
});

async function chamar(name: string, args: Record<string, unknown> = {}) {
  const resultado = await cliente.callTool({ name, arguments: args });
  const texto = (resultado.content as Array<{ text: string }>)[0].text;
  return { texto, erro: resultado.isError === true };
}

describe("ferramentas expostas", () => {
  it("oferece ping, as consultas e as alterações", async () => {
    const { tools } = await cliente.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual(
      ["cadastrar_compra", "criar_meta", "faturas_por_cartao", "gastos_por_categoria", "guardar_na_meta", "listar_categorias", "listar_metas", "listar_parcelas", "o_que_pesou", "orcamentos_do_mes", "ping", "projetar_meses", "registrar_pagamento", "resumo_do_mes", "saude_financeira", "simular_mudanca", "sugestoes_para_melhorar"],
    );
  });

  it("ping responde pong", async () => {
    expect((await chamar("ping")).texto).toBe("pong");
  });
});

describe("consultas dão a mesma resposta que o service (e portanto a API)", () => {
  it("quanto sobra em março", async () => {
    const { texto } = await chamar("resumo_do_mes", { mes: "2026-03" });
    expect(JSON.parse(texto)).toEqual(servico.resumoDoMes("2026-03"));
  });

  it("gastos por categoria", async () => {
    const { texto } = await chamar("gastos_por_categoria", { mes: "2026-03" });
    expect(JSON.parse(texto)).toEqual(servico.gastosPorCategoria("2026-03"));
  });

  it("saude_financeira e o_que_pesou devolvem o que o serviço calcula", async () => {
    expect(JSON.parse((await chamar("saude_financeira", { mes: "2026-03" })).texto)).toEqual(servico.saudeFinanceira("2026-03"));
    expect(JSON.parse((await chamar("o_que_pesou", { mes: "2026-03" })).texto)).toEqual(servico.agravantes("2026-03"));
    expect(JSON.parse((await chamar("orcamentos_do_mes", { mes: "2026-03" })).texto)).toEqual(servico.statusDosOrcamentos("2026-03"));
    expect(JSON.parse((await chamar("sugestoes_para_melhorar", { mes: "2026-03" })).texto)).toEqual(servico.sugestoes("2026-03"));
  });

  it("projeção, parcelas e simulação", async () => {
    expect(JSON.parse((await chamar("projetar_meses", { quantidade: 3 })).texto)).toEqual(servico.projetarMeses({ quantidade: 3 }));
    expect(JSON.parse((await chamar("listar_parcelas")).texto)).toEqual(servico.listarParcelas());

    const mudanca = { tipo: "valor_fixo", lancamentoId: 2, valorCentavos: 100000 };
    const simulada = JSON.parse((await chamar("simular_mudanca", { quantidade: 3, mudanca })).texto);
    expect(simulada.diferencaNoAcumuladoFinal).toBe(120000);
  });
});

describe("alterações pedem confirmação", () => {
  const compra = { contaId: 1, descricao: "Fogão", valorParcelaCentavos: 30000, totalParcelas: 2, primeiroMes: "2026-03", divisao: { pessoa: "Ana" } };

  it("sem confirmado=true nada é gravado e o texto explica o que seria gravado", async () => {
    const antes = servico.listarParcelas().length;
    const { texto } = await chamar("cadastrar_compra", compra);
    expect(texto).toContain("NADA FOI GRAVADO");
    expect(texto).toContain("Fogão");
    expect(texto).toContain("Ana");
    expect(servico.listarParcelas()).toHaveLength(antes);
  });

  it("com confirmado=true grava", async () => {
    const antes = servico.listarParcelas().length;
    await chamar("cadastrar_compra", { ...compra, confirmado: true });
    expect(servico.listarParcelas()).toHaveLength(antes + 1);
  });

  it("lista as metas com o progresso", async () => {
    servico.criarMeta({ nome: "Moto", valorAlvoCentavos: 10000, prazo: "2027-12", guardadoCentavos: 2500 });
    const metas: Array<{ nome: string }> = JSON.parse((await chamar("listar_metas")).texto);
    expect(metas.find((m) => m.nome === "Moto")).toMatchObject({ percentual: 25, faltaCentavos: 7500 });
  });

  it("mostra a categoria no que seria gravado e lista as categorias", async () => {
    const categorias = JSON.parse((await chamar("listar_categorias")).texto);
    const moradia = categorias.find((c: { nome: string }) => c.nome === "Moradia");
    const { texto } = await chamar("cadastrar_compra", { ...compra, categoriaId: moradia.id });
    expect(texto).toContain("categoria Moradia");
  });

  it("pagamento também só grava depois de confirmado", async () => {
    const pedido = { origem: "compra", origemId: 1, mes: "2026-03" };
    expect((await chamar("registrar_pagamento", pedido)).texto).toContain("NADA FOI GRAVADO");
    expect(servico.listarPagamentos()).toHaveLength(0);
    await chamar("registrar_pagamento", { ...pedido, confirmado: true });
    expect(servico.listarPagamentos()).toHaveLength(1);
  });

  it("erro de regra volta como mensagem legível, não como falha do servidor", async () => {
    const { texto, erro } = await chamar("cadastrar_compra", { ...compra, contaId: 99, confirmado: true });
    expect(erro).toBe(true);
    expect(texto).toBe("Conta não encontrada");
  });

  it("não existe ferramenta de exclusão", async () => {
    const { tools } = await cliente.listTools();
    expect(tools.some((t) => /remover|apagar|excluir/.test(t.name))).toBe(false);
  });
});

describe("gravar sem confirmação (opção do usuário)", () => {
  const compra = { contaId: 1, descricao: "Fogão", valorParcelaCentavos: 30000, totalParcelas: 2, primeiroMes: "2026-03" };

  it("desligada por padrão: pede confirmação", async () => {
    expect((await chamar("cadastrar_compra", compra)).texto).toContain("NADA FOI GRAVADO");
  });

  it("ligada: grava na hora, sem confirmado=true", async () => {
    servico.salvarPreferencia("claude.gravar_sem_confirmar", { ligado: true });
    const antes = servico.listarParcelas().length;
    await chamar("cadastrar_compra", compra);
    expect(servico.listarParcelas()).toHaveLength(antes + 1);
  });

  it("desligar de novo volta a pedir confirmação", async () => {
    servico.salvarPreferencia("claude.gravar_sem_confirmar", { ligado: true });
    servico.salvarPreferencia("claude.gravar_sem_confirmar", { ligado: false });
    expect((await chamar("cadastrar_compra", compra)).texto).toContain("NADA FOI GRAVADO");
  });

  it("metas: criar e guardar seguem a mesma regra", async () => {
    const meta = { nome: "Viagem", valorAlvoCentavos: 100000, prazo: "2027-12", guardadoCentavos: 0 };
    expect((await chamar("criar_meta", meta)).texto).toContain("NADA FOI GRAVADO");
    expect(servico.listarMetas().some((m) => m.nome === "Viagem")).toBe(false);
    await chamar("criar_meta", { ...meta, confirmado: true });
    const criada = servico.listarMetas().find((m) => m.nome === "Viagem")!;
    expect((await chamar("guardar_na_meta", { metaId: criada.id, valorCentavos: 5000 })).texto).toContain("NADA FOI GRAVADO");
    await chamar("guardar_na_meta", { metaId: criada.id, valorCentavos: 5000, confirmado: true });
    expect(servico.listarMetas().find((m) => m.id === criada.id)?.guardadoCentavos).toBe(5000);
  });
});
