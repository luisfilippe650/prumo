import { describe, expect, it } from "vitest";
import { centavosParaPlanilha, paraCsv } from "./csv";

describe("centavosParaPlanilha", () => {
  it("usa vírgula e sempre dois dígitos, inclusive negativos", () => {
    expect(centavosParaPlanilha(123456)).toBe("1234,56");
    expect(centavosParaPlanilha(5)).toBe("0,05");
    expect(centavosParaPlanilha(-1050)).toBe("-10,50");
    expect(centavosParaPlanilha(0)).toBe("0,00");
  });
});

describe("paraCsv", () => {
  it("separa com ponto e vírgula, começa com BOM e termina linhas com CRLF", () => {
    expect(paraCsv(["a", "b"], [["x", 2]])).toBe("\uFEFFa;b\r\nx;2\r\n");
  });

  it("coloca entre aspas o que tem ; aspas ou quebra de linha", () => {
    expect(paraCsv(["t"], [['diz "oi"; tchau'], ["duas\nlinhas"]])).toBe('\uFEFFt\r\n"diz ""oi""; tchau"\r\n"duas\nlinhas"\r\n');
  });

  it("neutraliza texto que a planilha leria como fórmula", () => {
    expect(paraCsv(["t"], [["=SOMA(A1)"], ["+1"], ["@x"]])).toBe("\uFEFFt\r\n'=SOMA(A1)\r\n'+1\r\n'@x\r\n");
  });
});
