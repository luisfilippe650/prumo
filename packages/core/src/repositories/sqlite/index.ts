import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import type { Categoria, Compra, Conta, LancamentoFixo, Meta, OrigemPagamento, Pagamento, Recebivel, SaldoInicial } from "../../dominio/tipos";
import type { ConfiguracaoRepository, MetasRepository, PagamentosRepository, Repositorios } from "../interfaces";
import { abrirBanco, executarEmTransacao } from "./banco";
import { RepositorioSqlite } from "./repositorio-sqlite";

class PagamentosSqlite extends RepositorioSqlite<Pagamento> implements PagamentosRepository {
  constructor(banco: DatabaseSync) {
    super(banco, "pagamentos", ["origem", "origemId", "mes", "valorCentavos", "data"]);
  }

  removerDaOrigem(origem: OrigemPagamento, origemId: number): void {
    this.banco.prepare("DELETE FROM pagamentos WHERE origem = ? AND origem_id = ?").run(origem, origemId);
  }
}

class MetasSqlite extends RepositorioSqlite<Meta> implements MetasRepository {
  constructor(banco: DatabaseSync) {
    super(banco, "metas", ["nome", "valorAlvoCentavos", "prazo", "guardadoCentavos"]);
  }

  atualizarGuardado(id: number, guardadoCentavos: number): void {
    this.banco.prepare("UPDATE metas SET guardado_centavos = ? WHERE id = ?").run(guardadoCentavos, id);
  }
}

const CHAVE_SALDO_INICIAL = "saldo_inicial";
// O prefixo impede que uma preferência sobrescreva uma configuração do app.
const chaveDePreferencia = (chave: string) => `preferencia:${chave}`;

class ConfiguracaoSqlite implements ConfiguracaoRepository {
  constructor(private readonly banco: DatabaseSync) {}

  obterSaldoInicial(): SaldoInicial | undefined {
    const linha = this.banco.prepare("SELECT valor FROM configuracao WHERE chave = ?").get(CHAVE_SALDO_INICIAL);
    return linha ? (JSON.parse(linha.valor as string) as SaldoInicial) : undefined;
  }

  obterPreferencia(chave: string): string | undefined {
    const linha = this.banco.prepare("SELECT valor FROM configuracao WHERE chave = ?").get(chaveDePreferencia(chave));
    return linha ? (linha.valor as string) : undefined;
  }

  salvarPreferencia(chave: string, valor: string): void {
    this.banco.prepare("INSERT OR REPLACE INTO configuracao (chave, valor) VALUES (?, ?)").run(chaveDePreferencia(chave), valor);
  }

  salvarSaldoInicial(saldo: SaldoInicial): void {
    this.banco
      .prepare("INSERT OR REPLACE INTO configuracao (chave, valor) VALUES (?, ?)")
      .run(CHAVE_SALDO_INICIAL, JSON.stringify(saldo));
  }
}

/**
 * Onde o banco de cada pessoa fica. O app e o servidor MCP usam o mesmo caminho,
 * e atualizar ou remover o pacote nunca mexe nessa pasta. `FINANCAS_DB` troca o caminho (testes e desenvolvimento).
 */
export function caminhoPadraoDoBanco(): string {
  return process.env.FINANCAS_DB || join(homedir(), ".local/share/financas/financas.db");
}

export interface BancoAberto {
  repositorios: Repositorios;
  fechar(): void;
}

export function abrirRepositoriosSqlite(caminho: string): BancoAberto {
  mkdirSync(dirname(caminho), { recursive: true });
  const banco = abrirBanco(caminho);
  const repositorios: Repositorios = {
    contas: new RepositorioSqlite<Conta>(banco, "contas", ["nome", "diaVencimento"]),
    categorias: new RepositorioSqlite<Categoria>(banco, "categorias", ["nome"]),
    metas: new MetasSqlite(banco),
    lancamentosFixos: new RepositorioSqlite<LancamentoFixo>(banco, "lancamentos_fixos", ["nome", "tipo", "valorCentavos", "mesInicio", "mesFim", "categoriaId"]),
    compras: new RepositorioSqlite<Compra>(banco, "compras", ["contaId", "categoriaId", "descricao", "valorParcelaCentavos", "totalParcelas", "primeiroMes"]),
    recebiveis: new RepositorioSqlite<Recebivel>(banco, "recebiveis", ["pessoa", "descricao", "valorParcelaCentavos", "totalParcelas", "primeiroMes", "compraId"]),
    pagamentos: new PagamentosSqlite(banco),
    configuracao: new ConfiguracaoSqlite(banco),
    transacao: (fazer) => executarEmTransacao(banco, fazer),
  };
  return { repositorios, fechar: () => banco.close() };
}
