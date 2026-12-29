import { DatabaseSync } from "node:sqlite";
import { migracoes } from "../../migrations";

export function abrirBanco(caminho: string): DatabaseSync {
  const banco = new DatabaseSync(caminho);
  // WAL e espera curta deixam a API e o MCP gravarem no mesmo arquivo sem travar.
  banco.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;");
  migrar(banco);
  return banco;
}

function migrar(banco: DatabaseSync): void {
  const { user_version: versaoAtual } = banco.prepare("PRAGMA user_version").get() as { user_version: number };
  for (const migracao of migracoes.filter((m) => m.versao > versaoAtual)) {
    executarEmTransacao(banco, () => {
      banco.exec(migracao.sql);
      banco.exec(`PRAGMA user_version = ${migracao.versao}`);
    });
  }
}

export function executarEmTransacao<T>(banco: DatabaseSync, fazer: () => T): T {
  if (banco.isTransaction) return fazer();
  banco.exec("BEGIN IMMEDIATE");
  try {
    const resultado = fazer();
    banco.exec("COMMIT");
    return resultado;
  } catch (erro) {
    banco.exec("ROLLBACK");
    throw erro;
  }
}
