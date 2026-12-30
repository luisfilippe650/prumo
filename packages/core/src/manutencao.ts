import { mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { dataDeHoje } from "./dominio/mes";
import { FinancasService } from "./services/financas-service";
import { abrirRepositoriosSqlite } from "./repositories/sqlite";

const PREFIXO_DO_BACKUP = "financas-";
const DIAS_ENTRE_BACKUPS = 7;
const BACKUPS_GUARDADOS = 8;

export const caminhoDoPainel = (caminhoDoBanco: string) => join(dirname(caminhoDoBanco), "painel.json");
export const pastaDeBackups = (caminhoDoBanco: string) => join(dirname(caminhoDoBanco), "backups");

/** Grava o resumo do mês em `painel.json` (primeiro num arquivo temporário, para quem lê nunca ver meia escrita). */
export function gravarPainel(servico: FinancasService, caminhoDoBanco: string, agora = new Date()): void {
  const destino = caminhoDoPainel(caminhoDoBanco);
  const temporario = `${destino}.tmp`;
  writeFileSync(temporario, JSON.stringify(servico.painelDoMes(agora), null, 2));
  renameSync(temporario, destino);
}

const dataDoBackup = (nome: string) => nome.slice(PREFIXO_DO_BACKUP.length, PREFIXO_DO_BACKUP.length + 10);
const listarBackups = (pasta: string) =>
  readdirSync(pasta).filter((n) => /^financas-\d{4}-\d{2}-\d{2}\.db$/.test(n)).sort();

const diasEntre = (de: string, ate: string) => Math.round((Date.parse(ate) - Date.parse(de)) / 86_400_000);

/**
 * Copia o banco inteiro (VACUUM INTO gera uma cópia consistente mesmo com o app aberto)
 * se o último backup tem mais de 7 dias, e mantém só os 8 mais recentes.
 * Devolve o caminho criado, ou null se ainda não era hora.
 */
export function fazerBackupSeNecessario(caminhoDoBanco: string, hoje: string): string | null {
  const pasta = pastaDeBackups(caminhoDoBanco);
  mkdirSync(pasta, { recursive: true });
  const existentes = listarBackups(pasta);
  const ultimo = existentes.at(-1);
  if (ultimo && diasEntre(dataDoBackup(ultimo), hoje) < DIAS_ENTRE_BACKUPS) return null;

  const destino = join(pasta, `${PREFIXO_DO_BACKUP}${hoje}.db`);
  rmSync(destino, { force: true });
  const banco = new DatabaseSync(caminhoDoBanco);
  try {
    banco.prepare("VACUUM INTO ?").run(destino);
  } finally {
    banco.close();
  }
  for (const antigo of listarBackups(pasta).slice(0, -BACKUPS_GUARDADOS)) rmSync(join(pasta, antigo));
  return destino;
}

/** O que o timer diário faz: atualiza o painel e, de semana em semana, o backup. */
export function executarManutencao(caminhoDoBanco: string, hoje = dataDeHoje()): { backup: string | null } {
  const { repositorios, fechar } = abrirRepositoriosSqlite(caminhoDoBanco);
  try {
    gravarPainel(new FinancasService(repositorios, () => hoje), caminhoDoBanco);
  } finally {
    fechar();
  }
  return { backup: fazerBackupSeNecessario(caminhoDoBanco, hoje) };
}
