import { timingSafeEqual } from "node:crypto";
import type { FastifyRequest } from "fastify";

export class ErroDeAutenticacao extends Error {}

/** Exige `Authorization: Bearer <token>` em toda rota registrada dentro do mesmo escopo. */
export function criarVerificadorDeToken(tokenEsperado: string) {
  const esperado = Buffer.from(tokenEsperado);
  return async (requisicao: FastifyRequest): Promise<void> => {
    const recebido = Buffer.from(requisicao.headers.authorization?.replace(/^Bearer /, "") ?? "");
    const confere = recebido.length === esperado.length && timingSafeEqual(recebido, esperado);
    if (!confere) throw new ErroDeAutenticacao("Token ausente ou inválido");
  };
}
