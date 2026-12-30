import { describe, expect, it } from "vitest";
import { criarClassificador, normalizarDescricao } from "./categorizacao";

const categorias = [
  { id: 1, nome: "Alimentação" },
  { id: 2, nome: "Transporte" },
  { id: 3, nome: "Assinaturas" },
  { id: 4, nome: "Pets" },
];

describe("criarClassificador", () => {
  it("normaliza acento, números e pontuação", () => {
    expect(normalizarDescricao("Padaria São João 12/03 *1234")).toBe("PADARIA SAO JOAO");
  });

  it("aprende com o que a pessoa já categorizou, ignorando números e prefixos comuns", () => {
    const classificar = criarClassificador([{ descricao: "Compra PETZ 0123", categoriaId: 4 }], categorias);
    expect(classificar("PETZ SAO PAULO 98")).toBe(4);
    expect(classificar("Pix enviado PETZ")).toBe(4);
  });

  it("usa a categoria mais frequente da marca", () => {
    const exemplos = [
      { descricao: "LOJA X", categoriaId: 1 },
      { descricao: "LOJA X 2", categoriaId: 2 },
      { descricao: "LOJA X 3", categoriaId: 2 },
    ];
    expect(criarClassificador(exemplos, categorias)("LOJA X 9")).toBe(2);
  });

  it("reconhece estabelecimentos conhecidos pelo nome da categoria", () => {
    const classificar = criarClassificador([], categorias);
    expect(classificar("UBER *TRIP 12/03")).toBe(2);
    expect(classificar("IFOOD *RESTAURANTE")).toBe(1);
    expect(classificar("Netflix.com")).toBe(3);
  });

  it("não chuta quando não sabe nem quando a categoria não existe", () => {
    const classificar = criarClassificador([], [{ id: 9, nome: "Outros" }]);
    expect(classificar("UBER TRIP")).toBeNull();
    expect(criarClassificador([], categorias)("XYZ QUALQUER COISA")).toBeNull();
  });

  it("ignora exemplos de categorias que não existem mais", () => {
    const classificar = criarClassificador([{ descricao: "PETZ", categoriaId: 77 }], categorias);
    expect(classificar("PETZ")).toBeNull();
  });
});
