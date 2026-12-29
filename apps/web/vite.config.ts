import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const API_EM_DESENVOLVIMENTO = "http://127.0.0.1:3333";
const rotasDaApi = ["resumo", "gastos-por-categoria", "faturas-por-conta", "projecao", "compras", "simulacoes", "pagamentos", "contas", "categorias", "metas", "preferencias", "lancamentos-fixos", "recebiveis", "saldo-inicial"];

// Em desenvolvimento a tela fala com a API pelo proxy, então não há CORS.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: Object.fromEntries(rotasDaApi.map((rota) => [`/${rota}`, API_EM_DESENVOLVIMENTO])),
  },
});
