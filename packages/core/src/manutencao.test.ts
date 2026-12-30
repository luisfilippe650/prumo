import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { executarManutencao, fazerBackupSeNecessario, pastaDeBackups, caminhoDoPainel } from "./manutencao";
import { abrirRepositoriosSqlite } from "./repositories/sqlite";
import { FinancasService } from "./services/financas-service";
import { popularDadosFicticios } from "./seed";

let pasta: string;
let banco: string;

beforeEach(() => {
  pasta = mkdtempSync(join(tmpdir(), "financas-manut-"));
  banco = join(pasta, "financas.db");
  const { repositorios, fechar } = abrirRepositoriosSqlite(banco);
  popularDadosFicticios(new FinancasService(repositorios, () => "2026-12-15"), "2026-12");
  fechar();
});
afterEach(() => rmSync(pasta, { recursive: true, force: true }));

describe("painel.json", () => {
  it("traz o resumo do mês e as faturas dos cartões", () => {
    executarManutencao(banco, "2026-12-15");
    const painel = JSON.parse(readFileSync(caminhoDoPainel(banco), "utf8"));
    expect(painel).toMatchObject({ mes: "2026-12", sobraCentavos: expect.any(Number) });
    expect(painel.cartoes.map((c: { nome: string }) => c.nome)).toEqual(["Cartão Roxo", "Cartão Azul"]);
    expect(existsSync(`${caminhoDoPainel(banco)}.tmp`)).toBe(false);
  });
});

describe("backup semanal", () => {
  it("cria a cópia, que abre como um banco com os mesmos dados", () => {
    const copia = fazerBackupSeNecessario(banco, "2026-12-15");
    expect(copia).toBe(join(pastaDeBackups(banco), "financas-2026-12-15.db"));
    const { repositorios, fechar } = abrirRepositoriosSqlite(copia as string);
    expect(repositorios.contas.listar()).toHaveLength(2);
    fechar();
  });

  it("só faz outro depois de 7 dias", () => {
    fazerBackupSeNecessario(banco, "2026-12-15");
    expect(fazerBackupSeNecessario(banco, "2026-12-21")).toBeNull();
    expect(fazerBackupSeNecessario(banco, "2026-12-22")).not.toBeNull();
    expect(readdirSync(pastaDeBackups(banco))).toHaveLength(2);
  });

  it("guarda só os 8 mais recentes e ignora arquivos de outra origem", () => {
    writeFileSync(join(pastaDeBackups(banco).replace(/backups$/, ""), "nada.txt"), "x");
    for (let semana = 0; semana < 10; semana++) {
      const dia = new Date(Date.UTC(2026, 0, 1 + semana * 7)).toISOString().slice(0, 10);
      fazerBackupSeNecessario(banco, dia);
    }
    const guardados = readdirSync(pastaDeBackups(banco));
    expect(guardados).toHaveLength(8);
    expect(guardados[0]).toBe("financas-2026-01-15.db");
  });
});
