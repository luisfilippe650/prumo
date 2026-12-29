import { mesSchema } from "@financas/core";
import type { FastifyRequest } from "fastify";
import { z } from "zod";

const idSchema = z.coerce.number().int().positive();

export const lerId = (requisicao: FastifyRequest): number => idSchema.parse((requisicao.params as { id: unknown }).id);

export const lerMes = (requisicao: FastifyRequest): string => mesSchema.parse((requisicao.params as { mes: unknown }).mes);
