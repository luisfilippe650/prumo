import { novaCompraSchema, novoPagamentoSchema, type FinancasService } from "@financas/core";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { comTratamentoDeErro, respostaComDados, respostaComTexto } from "../resposta";

const confirmado = z
  .boolean()
  .default(false)
  .describe("Deixe false para só ver o que seria gravado. Use true somente depois que o usuário disser sim.");

const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function pedirConfirmacao(resumo: string) {
  return respostaComTexto(
    `NADA FOI GRAVADO. Isto será gravado: ${resumo}\n` +
      "Mostre isso ao usuário e espere a confirmação. Se ele concordar, chame a ferramenta de novo com confirmado=true.",
  );
}

export function registrarAlteracoes(servidor: McpServer, servico: FinancasService): void {
  servidor.registerTool(
    "cadastrar_compra",
    {
      description:
        "Cadastra uma compra parcelada. Se informar `divisao`, metade de cada parcela vira um valor a receber da outra pessoa. " +
        "Grava dados: só use com confirmado=true depois de o usuário confirmar. Valores em centavos.",
      inputSchema: { ...novaCompraSchema.shape, confirmado },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    comTratamentoDeErro(({ confirmado: ok, ...dados }) => {
      const compra = novaCompraSchema.parse(dados);
      if (!ok) {
        const divisao = compra.divisao ? `, dividida com ${compra.divisao.pessoa}` : "";
        const categoria = servico.listarCategorias().find((c) => c.id === compra.categoriaId);
        const naCategoria = categoria ? `, categoria ${categoria.nome}` : "";
        return pedirConfirmacao(
          `compra "${compra.descricao}", ${compra.totalParcelas}x de ${reais(compra.valorParcelaCentavos)} a partir de ${compra.primeiroMes}${naCategoria}${divisao}.`,
        );
      }
      return respostaComDados(servico.cadastrarCompra(compra));
    }),
  );

  servidor.registerTool(
    "registrar_pagamento",
    {
      description:
        "Registra que uma parcela de compra foi paga, ou que um valor a receber foi recebido. " +
        "Grava dados: só use com confirmado=true depois de o usuário confirmar. Valores em centavos.",
      inputSchema: { ...novoPagamentoSchema.shape, confirmado },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    comTratamentoDeErro(({ confirmado: ok, ...dados }) => {
      const pagamento = novoPagamentoSchema.parse(dados);
      if (!ok) {
        const tipo = pagamento.origem === "compra" ? "pagamento da compra" : "recebimento do valor a receber";
        const valor = pagamento.valorCentavos ? reais(pagamento.valorCentavos) : "o valor da parcela";
        return pedirConfirmacao(`${tipo} nº ${pagamento.origemId}, parcela de ${pagamento.mes}, no valor de ${valor}.`);
      }
      return respostaComDados(servico.registrarPagamento(pagamento));
    }),
  );
}
