import { mkdtempSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { migracoes } from "../../migrations";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FinancasService } from "../../services/financas-service";
import { popularDadosFicticios } from "../../seed";
import { abrirRepositoriosSqlite } from ".";

let pasta: string;
let caminho: string;
const hoje = () => "2026-12-15";

beforeEach(() => {
  pasta = mkdtempSync(join(tmpdir(), "financas-teste-"));
  caminho = join(pasta, "teste.db");
});
afterEach(() => rmSync(pasta, { recursive: true, force: true }));

describe("banco SQLite", () => {
  it("os dados continuam lá depois de fechar e reabrir", () => {
    const primeiro = abrirRepositoriosSqlite(caminho);
    popularDadosFicticios(new FinancasService(primeiro.repositorios, hoje), "2026-12");
    primeiro.fechar();

    const segundo = abrirRepositoriosSqlite(caminho);
    const servico = new FinancasService(segundo.repositorios, hoje);
    expect(servico.listarContas()).toHaveLength(2);
    expect(servico.listarParcelas()).toHaveLength(2);
    expect(servico.obterSaldoInicial()).toEqual({ mes: "2026-12", valorCentavos: 120000 });
    segundo.fechar();
  });

  it("abrir de novo não repete migrations", () => {
    abrirRepositoriosSqlite(caminho).fechar();
    expect(() => abrirRepositoriosSqlite(caminho).fechar()).not.toThrow();
  });

  it("guarda mês final vazio como null e devolve null", () => {
    const { repositorios, fechar } = abrirRepositoriosSqlite(caminho);
    const criado = new FinancasService(repositorios, hoje).criarLancamentoFixo({ nome: "Salário", tipo: "renda", valorCentavos: 100, mesInicio: "2026-12", mesFim: null, categoriaId: null });
    expect(repositorios.lancamentosFixos.buscar(criado.id)?.mesFim).toBeNull();
    fechar();
  });

  it("transação desfaz tudo se algo falhar", () => {
    const { repositorios, fechar } = abrirRepositoriosSqlite(caminho);
    expect(() =>
      repositorios.transacao(() => {
        repositorios.contas.criar({ nome: "Temporária", diaVencimento: 5 });
        throw new Error("falhou no meio");
      }),
    ).toThrow("falhou no meio");
    expect(repositorios.contas.listar()).toEqual([]);
    fechar();
  });

  it("o banco recusa pagamento duplicado da mesma parcela", () => {
    const { repositorios, fechar } = abrirRepositoriosSqlite(caminho);
    const pagamento = { origem: "compra" as const, origemId: 1, mes: "2026-12", valorCentavos: 100, data: "2026-12-15" };
    repositorios.pagamentos.criar(pagamento);
    expect(() => repositorios.pagamentos.criar(pagamento)).toThrow();
    fechar();
  });

  it("atualiza um banco antigo (versão 1) sem perder dados e sem categoria nas compras antigas", () => {
    const antigo = new DatabaseSync(caminho);
    antigo.exec(migracoes[0].sql);
    antigo.exec("PRAGMA user_version = 1");
    antigo.exec("INSERT INTO contas (nome, dia_vencimento) VALUES ('Cartão Antigo', 5)");
    antigo.exec("INSERT INTO compras (conta_id, descricao, valor_parcela_centavos, total_parcelas, primeiro_mes) VALUES (1, 'Compra antiga', 1000, 3, '2026-12')");
    antigo.close();

    const { repositorios, fechar } = abrirRepositoriosSqlite(caminho);
    expect(repositorios.compras.listar()).toMatchObject([{ descricao: "Compra antiga", categoriaId: null }]);
    expect(repositorios.categorias.listar()).toEqual([]);
    fechar();
  });

  it("guarda metas e atualiza o valor guardado", () => {
    const { repositorios, fechar } = abrirRepositoriosSqlite(caminho);
    const meta = repositorios.metas.criar({ nome: "Viagem", valorAlvoCentavos: 5000, prazo: "2027-06", guardadoCentavos: 100 });
    repositorios.metas.atualizarGuardado(meta.id, 900);
    expect(repositorios.metas.buscar(meta.id)).toEqual({ ...meta, guardadoCentavos: 900 });
    expect(() => repositorios.metas.atualizarGuardado(meta.id, -1)).toThrow();
    fechar();
  });

  it("o banco recusa compra com categoria que não existe", () => {
    const { repositorios, fechar } = abrirRepositoriosSqlite(caminho);
    repositorios.contas.criar({ nome: "Cartão", diaVencimento: 5 });
    expect(() =>
      repositorios.compras.criar({ contaId: 1, categoriaId: 99, descricao: "X", valorParcelaCentavos: 100, totalParcelas: 1, primeiroMes: "2026-12" }),
    ).toThrow();
    fechar();
  });
});
