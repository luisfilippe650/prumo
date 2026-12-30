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

describe("formatos de bancos brasileiros (exemplos fictícios)", () => {
  it("Nubank: fatura com title/amount e conta com Valor/Descrição", () => {
    expect(lerExtrato("date,category,title,amount\n2026-12-02,restaurante,Ifood *Pizza,54.90\n")).toEqual([
      { data: "2026-12-02", descricao: "Ifood *Pizza", valorCentavos: 5490 },
    ]);
    expect(lerExtrato("Data,Valor,Identificador,Descrição\n03/12/2026,-35.00,abc,Transferência enviada pelo Pix\n")).toEqual([
      { data: "2026-12-03", descricao: "Transferência enviada pelo Pix", valorCentavos: -3500 },
    ]);
  });

  it("Inter: pula o título antes da tabela e prefere a Descrição ao Histórico", () => {
    const csv = "Extrato Conta Corrente\nPeríodo;01/12/2026 a 31/12/2026\n\nData Lançamento;Histórico;Descrição;Valor;Saldo\n05/12/2026;Compra no débito;UBER *TRIP;-18,70;1.000,00\n";
    expect(lerExtrato(csv)).toEqual([{ data: "2026-12-05", descricao: "UBER *TRIP", valorCentavos: -1870 }]);
  });

  it("C6: colunas separadas de entrada e saída", () => {
    const csv = "Data Lançamento,Data Contabilização,Título,Descrição,Entrada(R$),Saída(R$),Saldo do Dia(R$)\n06/12/2026,06/12/2026,PIX,Mercado Bom Preço,0,42.50,100\n07/12/2026,07/12/2026,SALARIO,Empresa X,3000.00,0,3100\n";
    expect(lerExtrato(csv)).toEqual([
      { data: "2026-12-06", descricao: "Mercado Bom Preço", valorCentavos: -4250 },
      { data: "2026-12-07", descricao: "Empresa X", valorCentavos: 300000 },
    ]);
  });

  it("Mercado Pago: nomes em inglês com sublinhado", () => {
    const csv = "RELEASE_DATE;TRANSACTION_TYPE;REFERENCE_ID;TRANSACTION_NET_AMOUNT;PARTIAL_BALANCE\n2026-12-08;Pagamento Loja Y;123;-99,90;500,00\n";
    expect(lerExtrato(csv)).toEqual([{ data: "2026-12-08", descricao: "Pagamento Loja Y", valorCentavos: -9990 }]);
  });
});
