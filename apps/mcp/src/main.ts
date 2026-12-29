import { dataDeHoje, FinancasService } from "@financas/core";
import { abrirRepositoriosSqlite, caminhoPadraoDoBanco } from "@financas/core/sqlite";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { criarServidorMcp } from "./servidor";

// No stdio, stdout é o protocolo: qualquer log precisa ir para stderr.
const caminhoDoBanco = caminhoPadraoDoBanco();
const { repositorios } = abrirRepositoriosSqlite(caminhoDoBanco);
const servico = new FinancasService(repositorios, dataDeHoje);

await criarServidorMcp(servico).connect(new StdioServerTransport());
console.error(`financas-mcp pronto (banco: ${caminhoDoBanco})`);
