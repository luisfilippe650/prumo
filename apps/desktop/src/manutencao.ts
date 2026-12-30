// Roda pelo timer do systemd (via ELECTRON_RUN_AS_NODE): atualiza o painel e faz o backup semanal.
import { executarManutencao } from "@financas/core/manutencao";
import { caminhoPadraoDoBanco } from "@financas/core/sqlite";

const caminho = caminhoPadraoDoBanco();
const { backup } = executarManutencao(caminho);
console.error(`financas-manutencao: painel atualizado${backup ? `, backup em ${backup}` : ""}`);
