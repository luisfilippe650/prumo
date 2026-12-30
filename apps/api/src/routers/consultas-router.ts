import type { FastifyInstance } from "fastify";
import type { criarConsultasController } from "../controllers/consultas-controller";

export function registrarRotasDeConsulta(app: FastifyInstance, controller: ReturnType<typeof criarConsultasController>) {
  app.get("/resumo/:mes", controller.resumoDoMes);
  app.get("/faturas-por-conta/:mes", controller.faturasPorConta);
  app.get("/gastos-por-categoria/:mes", controller.gastosPorCategoria);
  app.get("/orcamentos/:mes", controller.orcamentos);
  app.get("/saude/:mes", controller.saude);
  app.get("/sugestoes/:mes", controller.sugestoes);
  app.get("/agravantes/:mes", controller.agravantes);
  app.get("/projecao", controller.projetar);
  app.get("/compras", controller.listarParcelas);
  // Simular só calcula: por isso é POST (recebe corpo) mas não grava nada.
  app.post("/simulacoes", controller.simular);
}
