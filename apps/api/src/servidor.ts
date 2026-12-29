import type { FinancasService } from "@financas/core";
import fastifyStatic from "@fastify/static";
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
  /** Pasta com a tela já compilada. Se informada, a API também entrega a tela na mesma origem (sem CORS). */
  pastaDaTela?: string;
}

/** Monta o servidor sem abrir porta. Assim os testes usam `inject` e o app escolhe a porta depois. */
export function criarServidor({ servico, token, logs = false, pastaDaTela }: OpcoesDoServidor): FastifyInstance {
  const app = Fastify({ logger: logs });
  app.setErrorHandler(tratarErro);
  app.setNotFoundHandler(tratarRotaInexistente);

  // A tela é pública (só HTML, CSS e JS); os dados ficam atrás do token.
  if (pastaDaTela) app.register(fastifyStatic, { root: pastaDaTela });

  // As rotas ficam num escopo próprio para a regra do token valer só para elas.
  app.register(async (rotas) => {
    rotas.addHook("onRequest", criarVerificadorDeToken(token));
    registrarRotasDeConsulta(rotas, criarConsultasController(servico));
    registrarRotasDeCadastro(rotas, criarCadastrosController(servico));
  });

  return app;
}
