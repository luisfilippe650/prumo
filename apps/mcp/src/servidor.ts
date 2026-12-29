import type { FinancasService } from "@financas/core";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registrarAlteracoes } from "./ferramentas/alteracoes";
import { registrarConsultas } from "./ferramentas/consultas";

/** O servidor MCP é só mais uma porta de entrada: valida o pedido e chama o mesmo FinancasService da API. */
export function criarServidorMcp(servico: FinancasService): McpServer {
  const servidor = new McpServer({ name: "financas", version: "0.0.0" });
  registrarConsultas(servidor, servico);
  registrarAlteracoes(servidor, servico);
  return servidor;
}
