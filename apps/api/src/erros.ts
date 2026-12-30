import { ErroDeNegocio } from "@financas/core";
import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import { ZodError } from "zod";
import { ErroDeAutenticacao } from "./autenticacao";

interface RespostaDeErro {
  status: number;
  codigo: string;
  mensagem: string;
  detalhes?: unknown;
}

function traduzir(erro: unknown): RespostaDeErro {
  if (erro instanceof ZodError) {
    return { status: 400, codigo: "validacao", mensagem: "Dados inválidos", detalhes: erro.issues };
  }
  if (erro instanceof ErroDeNegocio) {
    const status = erro.codigo === "nao_encontrado" ? 404 : 422;
    return { status, codigo: erro.codigo, mensagem: erro.message };
  }
  if (erro instanceof ErroDeAutenticacao) {
    return { status: 401, codigo: "nao_autorizado", mensagem: erro.message };
  }
  const statusDoFastify = (erro as FastifyError).statusCode;
  if (statusDoFastify && statusDoFastify < 500) {
    return { status: statusDoFastify, codigo: "requisicao_invalida", mensagem: (erro as Error).message };
  }
  return { status: 500, codigo: "interno", mensagem: "Erro inesperado" };
}

function responder(resposta: FastifyReply, { status, codigo, mensagem, detalhes }: RespostaDeErro) {
  return resposta.code(status).send({ erro: { codigo, mensagem, detalhes } });
}

/** Todo erro sai no mesmo formato: { erro: { codigo, mensagem, detalhes? } }. */
export function tratarErro(erro: unknown, requisicao: FastifyRequest, resposta: FastifyReply) {
  const traduzido = traduzir(erro);
  if (traduzido.status === 500) requisicao.log.error(erro);
  return responder(resposta, traduzido);
}

export function tratarRotaInexistente(_requisicao: FastifyRequest, resposta: FastifyReply) {
  return responder(resposta, { status: 404, codigo: "nao_encontrado", mensagem: "Rota não encontrada" });
}
