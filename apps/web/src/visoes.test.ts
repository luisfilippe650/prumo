import { describe, expect, it } from "vitest";
import { ajustarVisao, alternarColuna, filtrarEOrdenar, moverColuna, proximaOrdem, type ColunaDefinida, type Visao } from "./visoes";

interface Linha { nome: string; valor: number }
const colunas: Array<ColunaDefinida<Linha>> = [
  { id: "nome", titulo: "Nome", valor: (l) => l.nome },
  { id: "valor", titulo: "Valor", valor: (l) => l.valor, texto: (l) => `R$ ${l.valor},00` },
];
const linhas: Linha[] = [{ nome: "Café", valor: 30 }, { nome: "Ação", valor: 5 }, { nome: "Bola", valor: 100 }];
const visao = (parcial: Partial<Visao> = {}): Visao => ({ colunas: ["nome", "valor"], ordem: null, filtro: "", ...parcial });

describe("filtrarEOrdenar", () => {
  it("filtra sem diferenciar maiúsculas nem acentos", () => {
    expect(filtrarEOrdenar(linhas, colunas, visao({ filtro: "cafe" })).map((l) => l.nome)).toEqual(["Café"]);
    expect(filtrarEOrdenar(linhas, colunas, visao({ filtro: "acao" })).map((l) => l.nome)).toEqual(["Ação"]);
  });

  it("filtra pelo texto exibido da coluna, mas só das colunas visíveis", () => {
    expect(filtrarEOrdenar(linhas, colunas, visao({ filtro: "R$ 100" }))).toHaveLength(1);
    expect(filtrarEOrdenar(linhas, colunas, visao({ colunas: ["nome"], filtro: "R$ 100" }))).toHaveLength(0);
  });

  it("ordena números como números e textos em português", () => {
    expect(filtrarEOrdenar(linhas, colunas, visao({ ordem: { coluna: "valor", direcao: "desc" } })).map((l) => l.valor)).toEqual([100, 30, 5]);
    expect(filtrarEOrdenar(linhas, colunas, visao({ ordem: { coluna: "nome", direcao: "asc" } })).map((l) => l.nome)).toEqual(["Ação", "Bola", "Café"]);
  });

  it("não altera a lista original", () => {
    const copia = [...linhas];
    filtrarEOrdenar(linhas, colunas, visao({ ordem: { coluna: "valor", direcao: "asc" } }));
    expect(linhas).toEqual(copia);
  });
});

describe("colunas", () => {
  const todas = ["a", "b", "c", "d"];
  it("esconde e mostra de volta no lugar de origem, mas sempre deixa uma coluna", () => {
    expect(alternarColuna(["a", "b", "c"], "b", todas)).toEqual(["a", "c"]);
    expect(alternarColuna(["a", "c"], "b", todas)).toEqual(["a", "b", "c"]);
    expect(alternarColuna(["a"], "a", todas)).toEqual(["a"]);
  });

  it("move para cima e para baixo sem passar das pontas", () => {
    expect(moverColuna(["a", "b", "c"], "b", -1)).toEqual(["b", "a", "c"]);
    expect(moverColuna(["a", "b", "c"], "c", 1)).toEqual(["a", "b", "c"]);
  });
});

describe("proximaOrdem", () => {
  it("alterna crescente, decrescente e sem ordem", () => {
    const primeira = proximaOrdem(null, "valor");
    const segunda = proximaOrdem(primeira, "valor");
    expect(primeira).toEqual({ coluna: "valor", direcao: "asc" });
    expect(segunda).toEqual({ coluna: "valor", direcao: "desc" });
    expect(proximaOrdem(segunda, "valor")).toBeNull();
    expect(proximaOrdem(segunda, "nome")).toEqual({ coluna: "nome", direcao: "asc" });
  });
});

describe("ajustarVisao", () => {
  it("remove colunas que não existem mais e volta ao padrão se não sobrar nenhuma", () => {
    expect(ajustarVisao(visao({ colunas: ["nome", "velha"], ordem: { coluna: "velha", direcao: "asc" } }), ["nome", "valor"], ["nome", "valor"])).toEqual(visao({ colunas: ["nome"] }));
    expect(ajustarVisao(visao({ colunas: ["velha"] }), ["nome", "valor"], ["nome", "valor"]).colunas).toEqual(["nome", "valor"]);
  });
});
