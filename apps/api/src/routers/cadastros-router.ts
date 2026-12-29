import type { FastifyInstance } from "fastify";
import type { criarCadastrosController } from "../controllers/cadastros-controller";

export function registrarRotasDeCadastro(app: FastifyInstance, controller: ReturnType<typeof criarCadastrosController>) {
  app.post("/compras", async (req, resposta) => resposta.code(201).send(controller.cadastrarCompra(req)));
  app.delete("/compras/:id", async (req, resposta) => resposta.code(204).send(controller.removerCompra(req)));

  app.get("/pagamentos", controller.listarPagamentos);
  app.post("/pagamentos", async (req, resposta) => resposta.code(201).send(controller.registrarPagamento(req)));
  app.delete("/pagamentos/:id", async (req, resposta) => resposta.code(204).send(controller.desfazerPagamento(req)));

  app.get("/contas", controller.listarContas);
  app.post("/contas", async (req, resposta) => resposta.code(201).send(controller.criarConta(req)));
  app.delete("/contas/:id", async (req, resposta) => resposta.code(204).send(controller.removerConta(req)));

  app.get("/categorias", controller.listarCategorias);
  app.post("/categorias", async (req, resposta) => resposta.code(201).send(controller.criarCategoria(req)));
  app.delete("/categorias/:id", async (req, resposta) => resposta.code(204).send(controller.removerCategoria(req)));

  app.get("/lancamentos-fixos", controller.listarLancamentosFixos);
  app.post("/lancamentos-fixos", async (req, resposta) => resposta.code(201).send(controller.criarLancamentoFixo(req)));
  app.delete("/lancamentos-fixos/:id", async (req, resposta) => resposta.code(204).send(controller.removerLancamentoFixo(req)));

  app.get("/recebiveis", controller.listarRecebiveis);
  app.post("/recebiveis", async (req, resposta) => resposta.code(201).send(controller.cadastrarRecebivel(req)));
  app.delete("/recebiveis/:id", async (req, resposta) => resposta.code(204).send(controller.removerRecebivel(req)));

  app.get("/saldo-inicial", controller.obterSaldoInicial);
  app.put("/saldo-inicial", controller.definirSaldoInicial);
}
