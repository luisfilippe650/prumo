import type { FinancasService } from "@financas/core";
import Fastify, { type FastifyInstance } from "fastify";
import { criarVerificadorDeToken } from "./autenticacao";
import { criarCadastrosController } from "./controllers/cadastros-controller";
import { criarConsultasController } from "./controllers/consultas-controller";
import { tratarErro, tratarRotaInexistente } from "./erros";
import { registrarRotasDeCadastro } from "./routers/cadastros-router";
import { registrarRotasDeConsulta } from "./routers/consultas-router";

interface OpcoesDoServidor {
  servico: FinancasService;
  token: string;
  logs?: boolean;
}

/** Monta o servidor sem abrir porta. Assim os testes usam `inject` e o app escolhe a porta depois. */
export function criarServidor({ servico, token, logs = false }: OpcoesDoServidor): FastifyInstance {
  const app = Fastify({ logger: logs });
  app.setErrorHandler(tratarErro);
  app.setNotFoundHandler(tratarRotaInexistente);

  // As rotas ficam num escopo próprio para a regra do token valer só para elas.
  app.register(async (rotas) => {
    rotas.addHook("onRequest", criarVerificadorDeToken(token));
    registrarRotasDeConsulta(rotas, criarConsultasController(servico));
    registrarRotasDeCadastro(rotas, criarCadastrosController(servico));
  });

  return app;
}
