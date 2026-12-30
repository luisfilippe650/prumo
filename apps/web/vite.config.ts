import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

// A versão do produto vem do pacote do app desktop, que é o que se instala.
const { version } = JSON.parse(readFileSync(new URL("../desktop/package.json", import.meta.url), "utf8")) as { version: string };

const API_EM_DESENVOLVIMENTO = "http://127.0.0.1:3333";
const rotasDaApi = ["resumo", "gastos-por-categoria", "faturas-por-conta", "projecao", "compras", "simulacoes", "pagamentos", "contas", "categorias", "metas", "preferencias", "lancamentos-fixos", "recebiveis", "saldo-inicial"];

// Em desenvolvimento a tela fala com a API pelo proxy, então não há CORS.
export default defineConfig({
  plugins: [react()],
  define: { __VERSAO_DO_APP__: JSON.stringify(version) },
  server: {
    proxy: Object.fromEntries(rotasDaApi.map((rota) => [`/${rota}`, API_EM_DESENVOLVIMENTO])),
  },
});
