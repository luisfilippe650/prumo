import { execFile } from "node:child_process";
import { promisify } from "node:util";

const executar = promisify(execFile);

async function saida(comando: string, argumentos: string[]): Promise<string | null> {
  try {
    return (await executar(comando, argumentos, { timeout: 5_000 })).stdout.trim();
  } catch {
    return null;
  }
}

/**
 * A tela está bloqueada? Pergunta ao GNOME (descanso de tela) e, se ele não responder, ao systemd-logind.
 * Devolve null quando não dá para saber (fora do GNOME, por exemplo).
 */
export async function telaEstaBloqueada(): Promise<boolean | null> {
  const gnome = await saida("gdbus", ["call", "--session", "--dest", "org.gnome.ScreenSaver", "--object-path", "/org/gnome/ScreenSaver", "--method", "org.gnome.ScreenSaver.GetActive"]);
  if (gnome !== null) return gnome.includes("true");

  const sessao = process.env.XDG_SESSION_ID;
  const logind = sessao ? await saida("loginctl", ["show-session", sessao, "-p", "LockedHint", "--value"]) : null;
  return logind === null ? null : logind === "yes";
}
