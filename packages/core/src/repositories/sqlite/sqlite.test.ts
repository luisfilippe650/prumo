import { mkdtempSync, rmSync } from "node:fs";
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
    const criado = new FinancasService(repositorios, hoje).criarLancamentoFixo({ nome: "Salário", tipo: "renda", valorCentavos: 100, mesInicio: "2026-12", mesFim: null });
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
});
