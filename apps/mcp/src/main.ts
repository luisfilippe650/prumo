import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { dataDeHoje, FinancasService } from "@financas/core";
import { abrirRepositoriosSqlite } from "@financas/core/sqlite";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { criarServidorMcp } from "./servidor";

// No stdio, stdout é o protocolo: qualquer log precisa ir para stderr.
const caminhoDoBanco = process.env.FINANCAS_DB ?? join(homedir(), ".local/share/financas/financas.db");
mkdirSync(dirname(caminhoDoBanco), { recursive: true });

const { repositorios } = abrirRepositoriosSqlite(caminhoDoBanco);
const servico = new FinancasService(repositorios, dataDeHoje);

await criarServidorMcp(servico).connect(new StdioServerTransport());
console.error(`financas-mcp pronto (banco: ${caminhoDoBanco})`);
