import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { EN } from "./i18n-en";

function arquivosDeCodigo(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) return arquivosDeCodigo(caminho);
    return /\.tsx?$/.test(nome) && !nome.endsWith(".test.ts") && nome !== "i18n-en.ts" ? [caminho] : [];
  });
}

const textosUsados = new Set(
  arquivosDeCodigo(__dirname).flatMap((arquivo) => [...readFileSync(arquivo, "utf8").matchAll(/\bt\(\s*("(?:[^"\\]|\\.)*")/g)].map((m) => JSON.parse(m[1]) as string)),
);

const marcadores = (texto: string) => [...texto.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("tradução para o inglês", () => {
  it("todo texto passado para t() tem tradução", () => {
    expect([...textosUsados].filter((texto) => !(texto in EN))).toEqual([]);
  });

  it("a tradução usa os mesmos {valores} do original", () => {
    const diferentes = Object.entries(EN).filter(([pt, en]) => marcadores(pt).join() !== marcadores(en).join());
    expect(diferentes).toEqual([]);
  });
});
