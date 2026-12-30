import { consultaDeProjecaoSchema, simulacaoSchema, type FinancasService } from "@financas/core";
import type { FastifyRequest } from "fastify";
import { z } from "zod";
import { lerMes } from "../leitura-da-requisicao";

// Na URL tudo chega como texto, então `quantidade` precisa ser convertida.
const consultaPelaUrl = consultaDeProjecaoSchema.extend({
  quantidade: z.coerce.number().int().min(1).max(60).default(12),
});

export function criarConsultasController(servico: FinancasService) {
  return {
    resumoDoMes: (requisicao: FastifyRequest) => servico.resumoDoMes(lerMes(requisicao)),
    faturasPorConta: (requisicao: FastifyRequest) => servico.faturasPorConta(lerMes(requisicao)),
    gastosPorCategoria: (requisicao: FastifyRequest) => servico.gastosPorCategoria(lerMes(requisicao)),
    orcamentos: (requisicao: FastifyRequest) => servico.statusDosOrcamentos(lerMes(requisicao)),
    saude: (requisicao: FastifyRequest) => servico.saudeFinanceira(lerMes(requisicao)),
    sugestoes: (requisicao: FastifyRequest) => servico.sugestoes(lerMes(requisicao)),
    agravantes: (requisicao: FastifyRequest) => servico.agravantes(lerMes(requisicao)),
    projetar: (requisicao: FastifyRequest) => servico.projetarMeses(consultaPelaUrl.parse(requisicao.query)),
    listarParcelas: () => servico.listarParcelas(),
    simular: (requisicao: FastifyRequest) => servico.simularMudanca(simulacaoSchema.parse(requisicao.body)),
  };
}
