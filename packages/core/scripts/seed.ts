import { mkdirSync, rmSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FinancasService } from "../src";
import { abrirRepositoriosSqlite } from "../src/repositories/sqlite";
import { popularDadosFicticios } from "../src/seed";

const caminho = process.env.FINANCAS_DB ?? fileURLToPath(new URL("../../../data/dev.db", import.meta.url));
mkdirSync(dirname(caminho), { recursive: true });
for (const sufixo of ["", "-wal", "-shm"]) rmSync(caminho + sufixo, { force: true });

const hoje = () => new Date().toISOString().slice(0, 10);
const { repositorios, fechar } = abrirRepositoriosSqlite(caminho);
popularDadosFicticios(new FinancasService(repositorios, hoje), hoje().slice(0, 7));
fechar();
console.log(`Banco de desenvolvimento criado em ${caminho}`);
