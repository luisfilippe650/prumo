import { randomBytes } from "node:crypto";
import { dataDeHoje, FinancasService } from "@financas/core";
import { abrirRepositoriosSqlite } from "@financas/core/sqlite";
import { criarServidor } from "./servidor";

export interface ApiEmExecucao {
  porta: number;
  token: string;
  parar(): Promise<void>;
}

interface OpcoesDaApi {
  caminhoDoBanco: string;
  /** Se omitido, um token novo é criado a cada abertura. */
  token?: string;
  /** 0 pede ao sistema uma porta livre. */
  porta?: number;
  /** Pasta da tela compilada (apps/web/dist). */
  pastaDaTela?: string;
}

/** Abre o banco e sobe a API só em 127.0.0.1, ou seja, inacessível de outras máquinas. */
export async function iniciarApi({ caminhoDoBanco, token = randomBytes(32).toString("hex"), porta = 0, pastaDaTela }: OpcoesDaApi): Promise<ApiEmExecucao> {
  const banco = abrirRepositoriosSqlite(caminhoDoBanco);
  const servico = new FinancasService(banco.repositorios, dataDeHoje);
  const app = criarServidor({ servico, token, logs: false, pastaDaTela });

  await app.listen({ host: "127.0.0.1", port: porta });
  const portaEscolhida = (app.server.address() as { port: number }).port;

  return {
    porta: portaEscolhida,
    token,
    parar: async () => {
      await app.close();
      banco.fechar();
    },
  };
}
