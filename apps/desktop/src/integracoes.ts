import { execFile } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { NOME_DO_SERVICO, NOME_DO_TIMER, gerarServico, gerarTimer } from "./unidades-systemd";

const executar = promisify(execFile);

export const UUID_DA_EXTENSAO = "financas@app-financias";

export interface EstadoDasIntegracoes {
  systemdDisponivel: boolean;
  timerAtivo: boolean;
  gnomeDisponivel: boolean;
  extensaoInstalada: boolean;
  extensaoAtiva: boolean;
}

export interface Caminhos {
  /** Executável do app (roda como Node para a manutenção). */
  executavel: string;
  scriptDeManutencao: string;
  pastaDaExtensao: string;
}

const pastaDoSystemd = () => join(homedir(), ".config/systemd/user");
const pastaDasExtensoes = () => join(homedir(), ".local/share/gnome-shell/extensions", UUID_DA_EXTENSAO);

async function rodar(comando: string, argumentos: string[]): Promise<{ ok: boolean; saida: string }> {
  try {
    const { stdout } = await executar(comando, argumentos, { timeout: 15_000 });
    return { ok: true, saida: stdout.trim() };
  } catch (erro) {
    const { stdout = "", stderr = "" } = erro as { stdout?: string; stderr?: string };
    return { ok: false, saida: `${stdout}${stderr}`.trim() };
  }
}

export async function estadoDasIntegracoes(): Promise<EstadoDasIntegracoes> {
  const [systemd, timer, gnome, extensoes] = await Promise.all([
    rodar("systemctl", ["--user", "is-system-running"]),
    rodar("systemctl", ["--user", "is-enabled", NOME_DO_TIMER]),
    rodar("gnome-extensions", ["version"]),
    rodar("gnome-extensions", ["list", "--enabled"]),
  ]);
  return {
    // "degraded" também significa que o systemd de usuário está de pé.
    systemdDisponivel: systemd.ok || /^(degraded|starting)$/.test(systemd.saida),
    timerAtivo: timer.ok,
    gnomeDisponivel: gnome.ok,
    extensaoInstalada: existsSync(join(pastaDasExtensoes(), "metadata.json")),
    extensaoAtiva: extensoes.saida.split("\n").includes(UUID_DA_EXTENSAO),
  };
}

export async function ativarTimer(caminhos: Caminhos): Promise<string> {
  mkdirSync(pastaDoSystemd(), { recursive: true });
  writeFileSync(join(pastaDoSystemd(), NOME_DO_SERVICO), gerarServico(caminhos.executavel, caminhos.scriptDeManutencao));
  writeFileSync(join(pastaDoSystemd(), NOME_DO_TIMER), gerarTimer());
  await rodar("systemctl", ["--user", "daemon-reload"]);
  const resultado = await rodar("systemctl", ["--user", "enable", "--now", NOME_DO_TIMER]);
  if (!resultado.ok) throw new Error(`Não foi possível ativar o timer: ${resultado.saida}`);
  // Roda uma vez agora, para o painel e o primeiro backup já existirem.
  await rodar("systemctl", ["--user", "start", NOME_DO_SERVICO]);
  return "Timer ativado. O painel é atualizado todo dia e o backup é feito toda semana.";
}

export async function desativarTimer(): Promise<string> {
  await rodar("systemctl", ["--user", "disable", "--now", NOME_DO_TIMER]);
  rmSync(join(pastaDoSystemd(), NOME_DO_TIMER), { force: true });
  rmSync(join(pastaDoSystemd(), NOME_DO_SERVICO), { force: true });
  await rodar("systemctl", ["--user", "daemon-reload"]);
  return "Timer desativado. Os backups já feitos continuam na pasta.";
}

export async function instalarExtensao(caminhos: Caminhos): Promise<string> {
  rmSync(pastaDasExtensoes(), { recursive: true, force: true });
  cpSync(caminhos.pastaDaExtensao, pastaDasExtensoes(), { recursive: true });
  const ativar = await rodar("gnome-extensions", ["enable", UUID_DA_EXTENSAO]);
  return ativar.ok
    ? "Extensão instalada e ativada."
    : "Extensão instalada. Saia da sessão e entre de novo para o GNOME reconhecê-la; depois ela é ativada sozinha.";
}

export async function removerExtensao(): Promise<string> {
  await rodar("gnome-extensions", ["disable", UUID_DA_EXTENSAO]);
  rmSync(pastaDasExtensoes(), { recursive: true, force: true });
  return "Extensão removida.";
}
