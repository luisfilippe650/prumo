import { describe, expect, it } from "vitest";
import { lerExtrato, valorParaCentavos } from "./extrato";

describe("valores do extrato", () => {
  it("entende os formatos brasileiro e americano, com sinal e parênteses", () => {
    expect(valorParaCentavos("1.234,56")).toBe(123456);
    expect(valorParaCentavos("1,234.56")).toBe(123456);
    expect(valorParaCentavos("-59,9")).toBe(-5990);
    expect(valorParaCentavos("R$ 10,00")).toBe(1000);
    expect(valorParaCentavos("(25,00)")).toBe(-2500);
    expect(valorParaCentavos("1.234")).toBe(123400);
    expect(valorParaCentavos("12")).toBe(1200);
    expect(valorParaCentavos("abc")).toBeNull();
    expect(valorParaCentavos("1,2345")).toBeNull();
  });
});

describe("ler extrato", () => {
  it("lê um OFX do banco, com e sem tags de fechamento", () => {
    const ofx = `OFXHEADER:100
<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>
<STMTTRN><TRXTYPE>DEBIT<DTPOSTED>20261203120000[-3:BRT]<TRNAMT>-45.90<MEMO>MERCADO  CENTRAL
</STMTTRN>
<STMTTRN><TRXTYPE>CREDIT<DTPOSTED>20261205<TRNAMT>3000.00<NAME>SALARIO</STMTTRN>
<STMTTRN><DTPOSTED>20261206<TRNAMT>0.00<MEMO>ZERO</STMTTRN>`;
    expect(lerExtrato(ofx)).toEqual([
      { data: "2026-12-03", descricao: "MERCADO CENTRAL", valorCentavos: -4590 },
      { data: "2026-12-05", descricao: "SALARIO", valorCentavos: 300000 },
    ]);
  });

  it("lê CSV com ponto e vírgula, vírgula decimal e aspas", () => {
    const csv = 'Data;Histórico;Valor\n03/12/2026;"Padaria; Esquina";-12,50\n04/12/2026;Salário;3.000,00\nlixo;sem data;1\n';
    expect(lerExtrato(csv)).toEqual([
      { data: "2026-12-03", descricao: "Padaria; Esquina", valorCentavos: -1250 },
      { data: "2026-12-04", descricao: "Salário", valorCentavos: 300000 },
    ]);
  });

  it("lê CSV com vírgula e datas ISO, e devolve [] quando não reconhece as colunas", () => {
    expect(lerExtrato("date,title,amount\n2026-12-01,Streaming,39.90\n")).toEqual([{ data: "2026-12-01", descricao: "Streaming", valorCentavos: 3990 }]);
    expect(lerExtrato("a;b;c\n1;2;3\n")).toEqual([]);
    expect(lerExtrato("")).toEqual([]);
  });
});
