import { beforeEach, describe, expect, it } from "vitest";
import { ErroDeNegocio } from "../erros";
import { criarRepositoriosEmMemoria } from "../repositories/memoria";
import { popularDadosFicticios } from "../seed";
import { FinancasService } from "./financas-service";

let servico: FinancasService;
let contaId: number;

beforeEach(() => {
  servico = new FinancasService(criarRepositoriosEmMemoria(), () => "2026-12-15");
  contaId = servico.criarConta({ nome: "Cartão Teste", diaVencimento: 10 }).id;
  servico.definirSaldoInicial({ mes: "2026-12", valorCentavos: 0 });
});

describe("cadastrar compra", () => {
  it("compra com divisão cria o recebível com o valor da outra pessoa", () => {
    const { compra, recebivel } = servico.cadastrarCompra({
      contaId, categoriaId: null, descricao: "TV", valorParcelaCentavos: 37499, totalParcelas: 3, primeiroMes: "2026-12", divisao: { pessoa: "Ana" },
    });
    expect(recebivel).toMatchObject({ pessoa: "Ana", valorParcelaCentavos: 18749, totalParcelas: 3, compraId: compra.id });
  });

  it("a fatura continua com o valor inteiro e a sobra considera a parte da outra pessoa", () => {
    servico.cadastrarCompra({ contaId, categoriaId: null, descricao: "TV", valorParcelaCentavos: 37499, totalParcelas: 3, primeiroMes: "2026-12", divisao: { pessoa: "Ana" } });
    expect(servico.resumoDoMes("2026-12")).toMatchObject({ faturas: 37499, recebiveis: 18749, sobra: -18750 });
  });

  it("recusa conta que não existe", () => {
    expect(() =>
      servico.cadastrarCompra({ contaId: 999, categoriaId: null, descricao: "X", valorParcelaCentavos: 100, totalParcelas: 1, primeiroMes: "2026-12" }),
    ).toThrow(ErroDeNegocio);
  });
});

describe("pagamentos", () => {
  const compraSimples = () =>
    servico.cadastrarCompra({ contaId, categoriaId: null, descricao: "Fogão", valorParcelaCentavos: 5000, totalParcelas: 2, primeiroMes: "2026-12" }).compra;

  it("usa o valor da parcela e a data de hoje quando não informados", () => {
    const pagamento = servico.registrarPagamento({ origem: "compra", origemId: compraSimples().id, mes: "2026-12" });
    expect(pagamento).toMatchObject({ valorCentavos: 5000, data: "2026-12-15" });
  });

  it("não aceita mês sem parcela nem pagamento repetido", () => {
    const { id } = compraSimples();
    expect(() => servico.registrarPagamento({ origem: "compra", origemId: id, mes: "2027-03" })).toThrow("Não há parcela");
    servico.registrarPagamento({ origem: "compra", origemId: id, mes: "2026-12" });
    expect(() => servico.registrarPagamento({ origem: "compra", origemId: id, mes: "2026-12" })).toThrow("já foi registrada");
  });

  it("lista recebíveis com pago, pendente e atrasado", () => {
    const servicoEmFevereiro = new FinancasService(criarRepositoriosEmMemoria(), () => "2027-02-10");
    const recebivel = servicoEmFevereiro.cadastrarRecebivel({ pessoa: "Bruno", descricao: "Viagem", valorParcelaCentavos: 1000, totalParcelas: 3, primeiroMes: "2026-12" });
    servicoEmFevereiro.registrarPagamento({ origem: "recebivel", origemId: recebivel.id, mes: "2026-12" });
    const status = servicoEmFevereiro.listarRecebiveis()[0].parcelas.map((p) => p.status);
    expect(status).toEqual(["pago", "atrasado", "pendente"]);
  });
});

describe("remoções", () => {
  it("remover a compra remove o recebível dividido e os pagamentos", () => {
    const { compra, recebivel } = servico.cadastrarCompra({ contaId, categoriaId: null, descricao: "TV", valorParcelaCentavos: 1000, totalParcelas: 2, primeiroMes: "2026-12", divisao: { pessoa: "Ana" } });
    servico.registrarPagamento({ origem: "compra", origemId: compra.id, mes: "2026-12" });
    servico.registrarPagamento({ origem: "recebivel", origemId: recebivel!.id, mes: "2026-12" });
    servico.removerCompra(compra.id);
    expect(servico.listarParcelas()).toEqual([]);
    expect(servico.listarRecebiveis()).toEqual([]);
    expect(servico.listarPagamentos()).toEqual([]);
  });

  it("não apaga conta que ainda tem compras", () => {
    servico.cadastrarCompra({ contaId, categoriaId: null, descricao: "TV", valorParcelaCentavos: 1000, totalParcelas: 1, primeiroMes: "2026-12" });
    expect(() => servico.removerConta(contaId)).toThrow("Remova as compras");
  });
});

describe("consultas e simulação", () => {
  it("lista parcelas com o mês em que cada uma termina", () => {
    servico.cadastrarCompra({ contaId, categoriaId: null, descricao: "TV", valorParcelaCentavos: 1000, totalParcelas: 3, primeiroMes: "2026-11" });
    expect(servico.listarParcelas()[0]).toMatchObject({ conta: "Cartão Teste", ultimoMes: "2027-01", parcelasRestantes: 2 });
  });

  it("simular não grava nada", () => {
    popularDadosFicticios(servico, "2026-12");
    const antes = servico.listarParcelas().length;
    servico.simularMudanca({ quantidade: 6, mudanca: { tipo: "nova_compra", compra: { contaId, categoriaId: null, descricao: "Moto", valorParcelaCentavos: 90000, totalParcelas: 12, primeiroMes: "2027-01" } } });
    expect(servico.listarParcelas()).toHaveLength(antes);
  });

  it("projeta a partir do mês atual por padrão", () => {
    expect(servico.projetarMeses({ quantidade: 3 }).map((r) => r.mes)).toEqual(["2026-12", "2027-01", "2027-02"]);
  });
});

describe("categorias", () => {
  it("cria, lista e recusa nome repetido (sem diferenciar maiúsculas)", () => {
    servico.criarCategoria({ nome: "Lazer" });
    expect(servico.listarCategorias().map((c) => c.nome)).toEqual(["Lazer"]);
    expect(() => servico.criarCategoria({ nome: "lazer" })).toThrow("Já existe");
  });

  it("compra e gasto fixo guardam a categoria; a lista de parcelas mostra o nome", () => {
    const { id } = servico.criarCategoria({ nome: "Moradia" });
    servico.cadastrarCompra({ contaId, categoriaId: id, descricao: "Sofá", valorParcelaCentavos: 1000, totalParcelas: 2, primeiroMes: "2026-12" });
    servico.criarLancamentoFixo({ nome: "Aluguel", tipo: "gasto", valorCentavos: 100000, mesInicio: "2026-12", mesFim: null, categoriaId: id });
    expect(servico.listarParcelas()[0].categoria).toBe("Moradia");
    expect(servico.listarLancamentosFixos()[0].categoriaId).toBe(id);
  });

  it("recusa categoria inexistente e categoria em renda", () => {
    expect(() => servico.cadastrarCompra({ contaId, categoriaId: 99, descricao: "X", valorParcelaCentavos: 100, totalParcelas: 1, primeiroMes: "2026-12" })).toThrow("Categoria não encontrada");
    const { id } = servico.criarCategoria({ nome: "Moradia" });
    expect(() => servico.criarLancamentoFixo({ nome: "Salário", tipo: "renda", valorCentavos: 100, mesInicio: "2026-12", mesFim: null, categoriaId: id })).toThrow("Só gastos");
  });

  it("não apaga categoria em uso, mas apaga a que está livre", () => {
    const usada = servico.criarCategoria({ nome: "Usada" });
    const livre = servico.criarCategoria({ nome: "Livre" });
    servico.cadastrarCompra({ contaId, categoriaId: usada.id, descricao: "X", valorParcelaCentavos: 100, totalParcelas: 1, primeiroMes: "2026-12" });
    expect(() => servico.removerCategoria(usada.id)).toThrow("usando essa categoria");
    servico.removerCategoria(livre.id);
    expect(servico.listarCategorias().map((c) => c.nome)).toEqual(["Usada"]);
  });
});

describe("gastos por categoria", () => {
  it("soma parcelas e gastos fixos, junta o que não tem categoria e ordena do maior para o menor", () => {
    popularDadosFicticios(servico, "2026-12");
    expect(servico.gastosPorCategoria("2026-12")).toEqual([
      { categoriaId: 1, nome: "Moradia", valorCentavos: 171000 }, // aluguel + internet + geladeira
      { categoriaId: null, nome: "Sem categoria", valorCentavos: 37499 }, // notebook
      { categoriaId: 6, nome: "Assinaturas", valorCentavos: 3990 },
    ]);
  });

  it("ignora o que ainda não começou ou já acabou", () => {
    popularDadosFicticios(servico, "2026-12");
    expect(servico.gastosPorCategoria("2026-11")).toEqual([]);
    expect(servico.gastosPorCategoria("2027-07").map((g) => g.nome)).toEqual(["Moradia", "Assinaturas"]);
  });
});

describe("organização das parcelas", () => {
  it("informa a parcela atual: no meio, antes de começar e depois de terminar", () => {
    servico.cadastrarCompra({ contaId, categoriaId: null, descricao: "No meio", valorParcelaCentavos: 100, totalParcelas: 6, primeiroMes: "2026-10" });
    servico.cadastrarCompra({ contaId, categoriaId: null, descricao: "Vai começar", valorParcelaCentavos: 100, totalParcelas: 2, primeiroMes: "2027-02" });
    servico.cadastrarCompra({ contaId, categoriaId: null, descricao: "Já acabou", valorParcelaCentavos: 100, totalParcelas: 2, primeiroMes: "2026-08" });
    expect(servico.listarParcelas().map((p) => p.parcelaAtual)).toEqual([3, null, null]);
  });

  it("resume a situação de quem me deve: em dia, atrasado e quitado", () => {
    const emFevereiro = new FinancasService(criarRepositoriosEmMemoria(), () => "2027-02-10");
    const nova = (descricao: string, primeiroMes: string, totalParcelas: number) =>
      emFevereiro.cadastrarRecebivel({ pessoa: "Bruno", descricao, valorParcelaCentavos: 1000, totalParcelas, primeiroMes });
    const emDia = nova("Em dia", "2027-02", 3);
    const atrasado = nova("Atrasado", "2026-12", 3);
    const quitado = nova("Quitado", "2027-01", 1);
    emFevereiro.registrarPagamento({ origem: "recebivel", origemId: quitado.id, mes: "2027-01" });
    emFevereiro.registrarPagamento({ origem: "recebivel", origemId: atrasado.id, mes: "2026-12" });

    const situacoes = Object.fromEntries(emFevereiro.listarRecebiveis().map((r) => [r.descricao, r.situacaoGeral]));
    expect(situacoes["Em dia"]).toEqual({ pagas: 0, atrasadas: 0, pendentes: 3, faltaReceberCentavos: 3000, situacao: "em_dia" });
    expect(situacoes["Atrasado"]).toEqual({ pagas: 1, atrasadas: 1, pendentes: 1, faltaReceberCentavos: 2000, situacao: "atrasado" });
    expect(situacoes["Quitado"]).toEqual({ pagas: 1, atrasadas: 0, pendentes: 0, faltaReceberCentavos: 0, situacao: "quitado" });
    expect(emDia.id).not.toBe(atrasado.id);
  });
});

describe("faturas por cartão", () => {
  it("soma as parcelas do mês por conta e separa o que falta pagar", () => {
    const outraConta = servico.criarConta({ nome: "Cartão Outro", diaVencimento: 20 }).id;
    const a = servico.cadastrarCompra({ contaId, categoriaId: null, descricao: "A", valorParcelaCentavos: 10000, totalParcelas: 3, primeiroMes: "2026-12" }).compra;
    servico.cadastrarCompra({ contaId, categoriaId: null, descricao: "B", valorParcelaCentavos: 2500, totalParcelas: 1, primeiroMes: "2026-12" });
    servico.cadastrarCompra({ contaId: outraConta, categoriaId: null, descricao: "C", valorParcelaCentavos: 700, totalParcelas: 2, primeiroMes: "2027-01" });
    servico.registrarPagamento({ origem: "compra", origemId: a.id, mes: "2026-12" });

    expect(servico.faturasPorConta("2026-12")).toMatchObject([
      { nome: "Cartão Teste", faturaCentavos: 12500, pendenteCentavos: 2500, quantidadeDeCompras: 2, diaVencimento: 10 },
      { nome: "Cartão Outro", faturaCentavos: 0, pendenteCentavos: 0, quantidadeDeCompras: 0 },
    ]);
    expect(servico.faturasPorConta("2027-01")[1]).toMatchObject({ faturaCentavos: 700, pendenteCentavos: 700 });
  });
});

describe("metas", () => {
  it("calcula progresso, quanto falta e quanto guardar por mês (mês atual conta)", () => {
    const meta = servico.criarMeta({ nome: "Viagem", valorAlvoCentavos: 100000, prazo: "2027-03", guardadoCentavos: 25000 });
    expect(meta).toMatchObject({ percentual: 25, faltaCentavos: 75000, mesesRestantes: 4, guardarPorMesCentavos: 18750, concluida: false });
  });

  it("arredonda para cima o valor mensal, para não chegar ao prazo faltando centavos", () => {
    const meta = servico.criarMeta({ nome: "X", valorAlvoCentavos: 1000, prazo: "2027-02", guardadoCentavos: 0 });
    expect(meta.guardarPorMesCentavos).toBe(334);
  });

  it("'guardei' soma ao que já estava guardado e conclui a meta", () => {
    const { id } = servico.criarMeta({ nome: "Viagem", valorAlvoCentavos: 50000, prazo: "2027-06", guardadoCentavos: 10000 });
    servico.guardarNaMeta(id, { valorCentavos: 15000 });
    const final = servico.guardarNaMeta(id, { valorCentavos: 25000 });
    expect(final).toMatchObject({ guardadoCentavos: 50000, percentual: 100, concluida: true, guardarPorMesCentavos: 0 });
    expect(servico.listarMetas()).toHaveLength(1);
  });

  it("avisa quando o prazo passou sem completar", () => {
    const meta = servico.criarMeta({ nome: "Antiga", valorAlvoCentavos: 10000, prazo: "2026-10", guardadoCentavos: 0 });
    expect(meta).toMatchObject({ prazoPassou: true, mesesRestantes: 0, guardarPorMesCentavos: 0 });
  });

  it("recusa valor guardado maior que a meta e meta inexistente", () => {
    expect(() => servico.criarMeta({ nome: "X", valorAlvoCentavos: 100, prazo: "2027-01", guardadoCentavos: 200 })).toThrow(ErroDeNegocio);
    expect(() => servico.guardarNaMeta(99, { valorCentavos: 1 })).toThrow("Meta não encontrada");
  });

  it("apaga a meta", () => {
    const { id } = servico.criarMeta({ nome: "X", valorAlvoCentavos: 100, prazo: "2027-01", guardadoCentavos: 0 });
    servico.removerMeta(id);
    expect(servico.listarMetas()).toEqual([]);
  });
});
