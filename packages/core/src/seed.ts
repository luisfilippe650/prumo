import { somarMeses } from "./dominio/mes";
import { CATEGORIAS_SUGERIDAS } from "./categorias-sugeridas";
import { FinancasService } from "./services/financas-service";

/** Dados 100% fictícios, só para desenvolvimento e testes. Nunca coloque dados reais aqui. */
export function popularDadosFicticios(servico: FinancasService, mesAtual: string): void {
  const cartaoRoxo = servico.criarConta({ nome: "Cartão Roxo", diaVencimento: 10 });
  const cartaoAzul = servico.criarConta({ nome: "Cartão Azul", diaVencimento: 20 });

  const [moradia, , , , , assinaturas] = CATEGORIAS_SUGERIDAS.map((nome) => servico.criarCategoria({ nome }).id);

  servico.definirSaldoInicial({ mes: mesAtual, valorCentavos: 120000 });
  servico.criarLancamentoFixo({ nome: "Salário", tipo: "renda", valorCentavos: 450000, mesInicio: mesAtual, mesFim: null, categoriaId: null });
  servico.criarLancamentoFixo({ nome: "Aluguel", tipo: "gasto", valorCentavos: 140000, mesInicio: mesAtual, mesFim: null, categoriaId: moradia });
  servico.criarLancamentoFixo({ nome: "Internet", tipo: "gasto", valorCentavos: 10000, mesInicio: mesAtual, mesFim: null, categoriaId: moradia });
  servico.criarLancamentoFixo({ nome: "Streaming", tipo: "gasto", valorCentavos: 3990, mesInicio: mesAtual, mesFim: null, categoriaId: assinaturas });

  servico.cadastrarCompra({ contaId: cartaoRoxo.id, categoriaId: null, descricao: "Notebook", valorParcelaCentavos: 37499, totalParcelas: 6, primeiroMes: mesAtual, divisao: { pessoa: "Ana" } });
  servico.cadastrarCompra({ contaId: cartaoAzul.id, categoriaId: moradia, descricao: "Geladeira", valorParcelaCentavos: 21000, totalParcelas: 10, primeiroMes: mesAtual });
  servico.criarMeta({ nome: "Reserva de emergência", valorAlvoCentavos: 600000, prazo: somarMeses(mesAtual, 11), guardadoCentavos: 150000 });
  servico.cadastrarRecebivel({ pessoa: "Bruno", descricao: "Viagem", valorParcelaCentavos: 15000, totalParcelas: 3, primeiroMes: mesAtual });
}
