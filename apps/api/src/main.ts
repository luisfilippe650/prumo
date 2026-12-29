import { fileURLToPath } from "node:url";
import { iniciarApi } from "./iniciar";

// Uso em desenvolvimento: sobe a API em cima do banco de desenvolvimento (data/dev.db).
const caminhoDoBanco = process.env.FINANCAS_DB ?? fileURLToPath(new URL("../../../data/dev.db", import.meta.url));
const api = await iniciarApi({ caminhoDoBanco, token: process.env.FINANCAS_TOKEN ?? "dev", porta: Number(process.env.PORT ?? 3333) });
console.error(`API em http://127.0.0.1:${api.porta} (token: ${api.token})`);
