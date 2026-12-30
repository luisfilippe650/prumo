import {
  guardarNaMetaSchema,
  novaCategoriaSchema,
  novaCompraSchema,
  novaContaSchema,
  novaMetaSchema,
  novoLancamentoFixoSchema,
  novoPagamentoSchema,
  novoRecebivelSchema,
  saldoInicialSchema,
  valorDePreferenciaSchema,
  definirOrcamentoSchema,
  type FinancasService,
} from "@financas/core";
import type { FastifyRequest } from "fastify";
import { lerChave, lerId } from "../leitura-da-requisicao";

export function criarCadastrosController(servico: FinancasService) {
  return {
    cadastrarCompra: (req: FastifyRequest) => servico.cadastrarCompra(novaCompraSchema.parse(req.body)),
    removerCompra: (req: FastifyRequest) => servico.removerCompra(lerId(req)),

    registrarPagamento: (req: FastifyRequest) => servico.registrarPagamento(novoPagamentoSchema.parse(req.body)),
    listarPagamentos: () => servico.listarPagamentos(),
    desfazerPagamento: (req: FastifyRequest) => servico.desfazerPagamento(lerId(req)),

    listarContas: () => servico.listarContas(),
    criarConta: (req: FastifyRequest) => servico.criarConta(novaContaSchema.parse(req.body)),
    removerConta: (req: FastifyRequest) => servico.removerConta(lerId(req)),

    listarCategorias: () => servico.listarCategorias(),
    criarCategoria: (req: FastifyRequest) => servico.criarCategoria(novaCategoriaSchema.parse(req.body)),
    removerCategoria: (req: FastifyRequest) => servico.removerCategoria(lerId(req)),

    listarMetas: () => servico.listarMetas(),
    criarMeta: (req: FastifyRequest) => servico.criarMeta(novaMetaSchema.parse(req.body)),
    guardarNaMeta: (req: FastifyRequest) => servico.guardarNaMeta(lerId(req), guardarNaMetaSchema.parse(req.body)),
    removerMeta: (req: FastifyRequest) => servico.removerMeta(lerId(req)),

    listarOrcamentos: () => servico.listarOrcamentos(),
    definirOrcamento: (req: FastifyRequest) => servico.definirOrcamento(lerId(req), definirOrcamentoSchema.parse(req.body).valorCentavos),

    listarLancamentosFixos: () => servico.listarLancamentosFixos(),
    criarLancamentoFixo: (req: FastifyRequest) => servico.criarLancamentoFixo(novoLancamentoFixoSchema.parse(req.body)),
    removerLancamentoFixo: (req: FastifyRequest) => servico.removerLancamentoFixo(lerId(req)),

    listarRecebiveis: () => servico.listarRecebiveis(),
    cadastrarRecebivel: (req: FastifyRequest) => servico.cadastrarRecebivel(novoRecebivelSchema.parse(req.body)),
    removerRecebivel: (req: FastifyRequest) => servico.removerRecebivel(lerId(req)),

    obterPreferencia: (req: FastifyRequest) => servico.obterPreferencia(lerChave(req)),
    salvarPreferencia: (req: FastifyRequest) => servico.salvarPreferencia(lerChave(req), valorDePreferenciaSchema.parse(req.body)),

    obterSaldoInicial: () => servico.obterSaldoInicial(),
    definirSaldoInicial: (req: FastifyRequest) => servico.definirSaldoInicial(saldoInicialSchema.parse(req.body)),
  };
}
